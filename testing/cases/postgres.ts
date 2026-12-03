import { positive, rejected } from "@titan/test-factories";

export const postgresMigrationCases = {
  positive: [
    positive("fresh schema and journal commit together", ["fresh"], true),
    positive("a new owner checks the retained journal", ["restart"], true),
    positive("an append applies only the new migration", ["append"], true),
    positive("separate owners serialize the same plan", ["concurrent"], true),
    positive("an empty plan records control readiness only", ["empty"], true),
  ],
  negative: [
    rejected("a locked journal cannot hold readiness indefinitely", ["locked"], true),
    rejected("a statement error rolls back schema and journal", ["statement"], true),
    rejected("migration text cannot commit outside its journal transaction", ["commit"], true),
    rejected("migration text cannot roll back its journal transaction", ["rollback"], true),
    rejected("changed source history blocks readiness", ["changed"], true),
    rejected("a journal gap blocks readiness", ["gap"], true),
    rejected("a newer journal blocks an older owner", ["newer"], true),
    rejected("changed committed history invalidates readiness", ["readiness"], true),
    rejected("a terminated backend cannot retain partial migration state", ["terminate"], true),
  ],
};

export const postgresOwnerCases = {
  positive: [
    positive("connection ownership is lazy", ["lazy"], true),
    positive("closing an unused owner is repeatable", ["close"], true),
    positive("a closed owner never reports readiness", ["closed-ready"], true),
  ],
  negative: [
    rejected("an owner rejects a second active migration", ["busy"], true),
    rejected("a closed owner cannot reconnect", ["closed-migrate"], true),
    rejected("source digest refusal occurs before a connection", ["digest"], true),
    rejected("migration versions must be contiguous", ["versions"], true),
    rejected("migration bytes are bounded", ["bytes"], true),
    rejected("a connection URL must use PostgreSQL", ["url"], true),
  ],
};
