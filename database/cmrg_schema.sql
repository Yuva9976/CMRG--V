-- ============================================================
-- CMRG - Research Grant Portal
-- Database Schema
-- Created: 2026-02-28
-- ============================================================

CREATE DATABASE IF NOT EXISTS cmrg_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE cmrg_db;

-- ============================================================
-- 1. USERS
-- ============================================================
CREATE TABLE IF NOT EXISTS Users (
    id            INT UNSIGNED      NOT NULL AUTO_INCREMENT,
    name          VARCHAR(150)      NOT NULL,
    email         VARCHAR(255)      NOT NULL UNIQUE,
    password      VARCHAR(255)      NOT NULL,          -- store hashed passwords (bcrypt / argon2)
    role          ENUM(
                      'Admin',
                      'Faculty_PI',
                      'Student_PI',
                      'Expert'
                  )                 NOT NULL DEFAULT 'Faculty_PI',
    is_active     TINYINT(1)        NOT NULL DEFAULT 1,
    created_at    DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    INDEX idx_users_email (email),
    INDEX idx_users_role  (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Portal users with role-based access';


-- ============================================================
-- 2. INSTITUTIONS
--    Supports 21 Universities and 334 Colleges (355 total)
-- ============================================================
CREATE TABLE IF NOT EXISTS Institutions (
    id              INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    name            VARCHAR(300)    NOT NULL,
    type            ENUM(
                        'University',
                        'College'
                    )               NOT NULL,
    district        VARCHAR(100)    NOT NULL,
    state           VARCHAR(100)    NOT NULL DEFAULT 'Tamil Nadu',
    is_active       TINYINT(1)      NOT NULL DEFAULT 1,
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    INDEX idx_inst_type     (type),
    INDEX idx_inst_district (district)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Universities (21) and Colleges (334) supported by the portal';


-- ============================================================
-- 3. PROPOSALS
-- ============================================================
CREATE TABLE IF NOT EXISTS Proposals (
    id              INT UNSIGNED        NOT NULL AUTO_INCREMENT,
    user_id         INT UNSIGNED        NOT NULL,
    institution_id  INT UNSIGNED        NULL,          -- optional link to institution
    title           VARCHAR(300)        NOT NULL,
    type            ENUM(
                        'Faculty-led',
                        'Student-led'
                    )                   NOT NULL,
    discipline      VARCHAR(200)        NOT NULL,
    abstract        TEXT                NOT NULL,
    budget_total    DECIMAL(15, 2)      NOT NULL DEFAULT 0.00,
    status          ENUM(
                        'Draft',
                        'Submitted',
                        'Under_Scrutiny',
                        'Under_Expert_Review',
                        'Expert_Review_Complete',
                        'Screening_Complete',
                        'Approved',
                        'Rejected'
                    )                   NOT NULL DEFAULT 'Draft',
    submitted_at    DATETIME            NULL,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    CONSTRAINT fk_proposals_user
        FOREIGN KEY (user_id)        REFERENCES Users(id)        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_proposals_inst
        FOREIGN KEY (institution_id) REFERENCES Institutions(id) ON DELETE SET NULL ON UPDATE CASCADE,

    INDEX idx_prop_user_id   (user_id),
    INDEX idx_prop_status    (status),
    INDEX idx_prop_type      (type),
    INDEX idx_prop_created   (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Research grant proposals submitted by Faculty_PI and Student_PI';


-- ============================================================
-- 4. BUDGET_DETAILS
-- ============================================================
CREATE TABLE IF NOT EXISTS Budget_Details (
    id              INT UNSIGNED        NOT NULL AUTO_INCREMENT,
    proposal_id     INT UNSIGNED        NOT NULL,
    head            ENUM(
                        'Equipment',
                        'Manpower',
                        'Travel',
                        'Consumables',
                        'Contingency',
                        'Overheads',
                        'Software',
                        'Publication',
                        'Other'
                    )                   NOT NULL,
    description     VARCHAR(500)        NULL,
    amount          DECIMAL(15, 2)      NOT NULL DEFAULT 0.00,
    created_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    CONSTRAINT fk_budget_proposal
        FOREIGN KEY (proposal_id) REFERENCES Proposals(id) ON DELETE CASCADE ON UPDATE CASCADE,

    INDEX idx_budget_proposal (proposal_id),
    INDEX idx_budget_head     (head)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Line-item budget breakdown per proposal';


-- ============================================================
-- 5. DOCUMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS Documents (
    id              INT UNSIGNED        NOT NULL AUTO_INCREMENT,
    proposal_id     INT UNSIGNED        NOT NULL,
    file_path       VARCHAR(500)        NOT NULL,
    original_name   VARCHAR(255)        NULL,
    file_size_kb    INT UNSIGNED        NULL,
    mime_type       VARCHAR(100)        NULL,
    doc_type        ENUM(
                        'Resume',
                        'ID_Proof',
                        'Proposal_Document',
                        'Budget_Justification',
                        'Ethics_Clearance',
                        'NOC',
                        'Publication',
                        'Other'
                    )                   NOT NULL,
    uploaded_by     INT UNSIGNED        NULL,          -- references Users(id)
    uploaded_at     DATETIME            NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    CONSTRAINT fk_docs_proposal
        FOREIGN KEY (proposal_id) REFERENCES Proposals(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_docs_uploader
        FOREIGN KEY (uploaded_by) REFERENCES Users(id)    ON DELETE SET NULL ON UPDATE CASCADE,

    INDEX idx_docs_proposal  (proposal_id),
    INDEX idx_docs_doc_type  (doc_type),
    INDEX idx_docs_uploader  (uploaded_by)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Supporting documents uploaded against a proposal';


-- ============================================================
-- TRIGGER: Keep Proposals.budget_total in sync
--          automatically whenever Budget_Details rows change
-- ============================================================

DELIMITER $$

-- After INSERT
CREATE TRIGGER trg_budget_sync_insert
AFTER INSERT ON Budget_Details
FOR EACH ROW
BEGIN
    UPDATE Proposals
    SET    budget_total = (
               SELECT COALESCE(SUM(amount), 0)
               FROM   Budget_Details
               WHERE  proposal_id = NEW.proposal_id
           )
    WHERE  id = NEW.proposal_id;
END$$

-- After UPDATE
CREATE TRIGGER trg_budget_sync_update
AFTER UPDATE ON Budget_Details
FOR EACH ROW
BEGIN
    UPDATE Proposals
    SET    budget_total = (
               SELECT COALESCE(SUM(amount), 0)
               FROM   Budget_Details
               WHERE  proposal_id = NEW.proposal_id
           )
    WHERE  id = NEW.proposal_id;
END$$

-- After DELETE
CREATE TRIGGER trg_budget_sync_delete
AFTER DELETE ON Budget_Details
FOR EACH ROW
BEGIN
    UPDATE Proposals
    SET    budget_total = (
               SELECT COALESCE(SUM(amount), 0)
               FROM   Budget_Details
               WHERE  proposal_id = OLD.proposal_id
           )
    WHERE  id = OLD.proposal_id;
END$$

DELIMITER ;


-- ============================================================
-- SEED DATA – sample Admin user (change password before use!)
-- ============================================================
INSERT INTO Users (name, email, password, role) VALUES
(
    'CMRG Administrator',
    'admin@cmrg.edu.in',
    '$2b$12$CHANGE_THIS_TO_A_REAL_BCRYPT_HASH',   -- replace with actual hash
    'Admin'
);
