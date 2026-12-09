-- REVIEW PROPOSAL ONLY. Never executed by the migration.
-- Re-check the target database for equivalent indexes before applying.

-- Suggested index: catalog review lookups filter by product_id.
ALTER TABLE reviews ADD INDEX idx_reviews_product_id (product_id);

-- Tables without a primary key in the 31-table localhost Prisma introspection:
-- none. The seven CRM tables absent from that local database could not be
-- evaluated; do not infer their primary-key status from this list.

-- Least-privilege application account example. Create the account separately
-- with a secret-managed password. This grants application DML only; it does
-- not grant schema, index, user-management, or grant-option privileges.
GRANT SELECT, INSERT, UPDATE, DELETE ON `pureera`.* TO 'pureera_app'@'localhost';
