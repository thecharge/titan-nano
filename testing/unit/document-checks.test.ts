import { unit } from "@titan/test-factories";
import {
  documentTreeCases,
  plainTextCases,
  specificationCheckCases,
} from "../cases/document-checks.ts";
import {
  documentTreeCheck,
  plainTextFindings,
  specificationCheck,
} from "../factories/document-checks.ts";

unit(plainTextFindings, plainTextCases);
unit(specificationCheck, specificationCheckCases);
unit(documentTreeCheck, documentTreeCases);
