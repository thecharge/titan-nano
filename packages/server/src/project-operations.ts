import type { Catalog } from "@titan/catalog";
import { ProjectOperations } from "@titan/constants";
import { ProjectMessages } from "@titan/messages";
import { type OperationHandler, ProjectOperationSchemas } from "@titan/types";

export function projectOperations(catalog: Catalog): readonly OperationHandler[] {
  return [
    {
      name: ProjectOperations.people,
      description: ProjectMessages.people,
      ...ProjectOperationSchemas[ProjectOperations.people],
      execute: (identity, input) => catalog.projects.people(identity, input),
    },
    {
      name: ProjectOperations.create,
      description: ProjectMessages.create,
      ...ProjectOperationSchemas[ProjectOperations.create],
      execute: (identity, input) => catalog.projects.create(identity, input),
    },
    {
      name: ProjectOperations.update,
      description: ProjectMessages.update,
      ...ProjectOperationSchemas[ProjectOperations.update],
      execute: (identity, input) => catalog.projects.update(identity, input),
    },
    {
      name: ProjectOperations.read,
      description: ProjectMessages.read,
      ...ProjectOperationSchemas[ProjectOperations.read],
      execute: (identity, input) => catalog.projects.read(identity, input),
    },
    {
      name: ProjectOperations.list,
      description: ProjectMessages.list,
      ...ProjectOperationSchemas[ProjectOperations.list],
      execute: (identity, input) => catalog.projects.list(identity, input),
    },
    {
      name: ProjectOperations.history,
      description: ProjectMessages.history,
      ...ProjectOperationSchemas[ProjectOperations.history],
      execute: (identity, input) => catalog.projects.history(identity, input),
    },
    {
      name: ProjectOperations.events,
      description: ProjectMessages.events,
      ...ProjectOperationSchemas[ProjectOperations.events],
      execute: (identity, input) => catalog.projects.events(identity, input),
    },
    {
      name: ProjectOperations.selection,
      description: ProjectMessages.selection,
      ...ProjectOperationSchemas[ProjectOperations.selection],
      execute: (identity) => catalog.projectContexts.selection(identity),
    },
    {
      name: ProjectOperations.select,
      description: ProjectMessages.select,
      ...ProjectOperationSchemas[ProjectOperations.select],
      execute: (identity, input) => catalog.projectContexts.select(identity, input),
    },
    {
      name: ProjectOperations.contexts,
      description: ProjectMessages.contexts,
      ...ProjectOperationSchemas[ProjectOperations.contexts],
      execute: (identity, input) => catalog.projectContexts.list(identity, input),
    },
    {
      name: ProjectOperations.release,
      description: ProjectMessages.release,
      ...ProjectOperationSchemas[ProjectOperations.release],
      execute: (identity, input) => catalog.projectContexts.release(identity, input),
    },
    {
      name: ProjectOperations.contextHistory,
      description: ProjectMessages.contextHistory,
      ...ProjectOperationSchemas[ProjectOperations.contextHistory],
      execute: (identity, input) => catalog.projectContexts.history(identity, input),
    },
  ];
}
