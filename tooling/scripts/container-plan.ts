import { ContainerSettings, ContainerWords } from "@titan/constants";
import type { ContainerAction, ContainerEngine } from "@titan/types";

export function containerPlan(engine: ContainerEngine, action: ContainerAction): readonly string[] {
  if (action === ContainerSettings.build) return [engine, ...ContainerSettings.buildArguments];
  if (action === ContainerSettings.start) {
    return [engine, ...ContainerSettings.startArguments, ContainerSettings.postgres];
  }
  if (action === ContainerSettings.stop) {
    return [
      engine,
      ContainerWords.stop,
      ContainerWords.time,
      ContainerWords.grace,
      ContainerSettings.container,
    ];
  }
  if (action === ContainerSettings.remove) {
    return [engine, ContainerWords.rm, ContainerSettings.container];
  }
  return [
    engine,
    ContainerWords.ps,
    ContainerWords.all,
    ContainerWords.filter,
    ContainerWords.filterLabel + ContainerSettings.label,
  ];
}
