import { TestCleanup, TestCleanupKind, TextSymbol } from "@titan/constants";
import { TestCleanupMessage } from "@titan/messages";
import { TestCleanupLabelsSchema, TestCleanupTargetSchema } from "@titan/types";

export function testCleanupOwner(input: unknown): boolean {
  const labels = TestCleanupLabelsSchema.parse(input);
  return (
    labels?.[TestCleanup.Label] === TestCleanup.LabelValue ||
    TestCleanup.Project.test(labels?.[TestCleanup.ProjectLabel] ?? TextSymbol.Empty)
  );
}

export function checkedTestCleanupTarget(input: unknown) {
  const target = TestCleanupTargetSchema.parse(input);
  const valid = {
    [TestCleanupKind.Container]: TestCleanup.Id.test(target.id),
    [TestCleanupKind.Volume]: TestCleanup.Volume.test(target.id),
    [TestCleanupKind.Image]: TestCleanup.Image.test(target.id),
    [TestCleanupKind.Cache]: TestCleanup.Caches.some((path) => path === target.id),
  };
  if (!valid[target.kind]) throw new Error(TestCleanupMessage.Invalid);
  return target;
}
