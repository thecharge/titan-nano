import {
  BootstrapEnvironmentSchema,
  ContainerConfigurationSchema,
  IdentityIssuerSchema,
  LocalConfigurationSchema,
  SavedInstallationSchema,
  SdkConfigurationSchema,
} from "@titan/types";

export const urlContractCases = [
  { name: "SDK origin", schema: SdkConfigurationSchema.shape.origin },
  { name: "identity issuer", schema: IdentityIssuerSchema },
  { name: "saved database", schema: SavedInstallationSchema.shape.databaseUrl },
  { name: "bootstrap database", schema: BootstrapEnvironmentSchema.shape.databaseUrl.unwrap() },
  { name: "local database", schema: LocalConfigurationSchema.shape.databaseUrl },
  { name: "container origin", schema: ContainerConfigurationSchema.shape.origin },
];

export const malformedUrlContractCases = urlContractCases.flatMap((entry) =>
  ["undefined", "not-a-url"].map((value) => ({ ...entry, value })),
);
