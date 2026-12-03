import { unit } from "@titan/test-factories";
import { postgresMigrationCases, postgresOwnerCases } from "../cases/postgres.ts";
import { postgresMigration, postgresOwner } from "../factories/postgres.ts";

unit(postgresMigration, postgresMigrationCases);
unit(postgresOwner, postgresOwnerCases);
