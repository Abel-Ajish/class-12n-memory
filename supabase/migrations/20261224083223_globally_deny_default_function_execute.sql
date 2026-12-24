-- PostgreSQL grants EXECUTE on newly created functions to PUBLIC by
-- default. A schema-specific REVOKE does not cancel that global default.
-- Revoke it for functions created by the normal migration owner. Existing
-- functions and explicit per-schema grants (including Storage defaults)
-- remain unchanged.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;
