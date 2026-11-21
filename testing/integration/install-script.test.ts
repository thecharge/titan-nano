import { unit } from "@titan/test-factories";
import {
  bootstrapUpdateCases,
  installBootstrapCases,
  installScriptCases,
  managedLifecycleCases,
} from "../cases/install-script.ts";
import {
  bootstrapUpdate,
  installBootstrap,
  managedLifecycle,
  startScript,
} from "../factories/install-script.ts";

unit(startScript, installScriptCases);
unit(installBootstrap, installBootstrapCases);
unit(bootstrapUpdate, bootstrapUpdateCases);
unit(managedLifecycle, managedLifecycleCases);
