export const CalibrationMessages = {
  datasetSave: "Create or revise a versioned held-out evaluation dataset with exposure tracking.",
  evaluate:
    "Measure false acceptance, false rejection, abstention, coverage, uncertainty, and contamination.",
  policyUpdate:
    "Update evaluator version, drift monitoring, or automatic gate activation for a domain.",
  read: "Read a calibration dataset, its evaluation reports, and gate status.",
  list: "List calibration datasets and active domain gate policies.",
  missing: "This calibration dataset is not available.",
  adjudicationReasonRequired:
    "Changing an existing reference label requires an explicit adjudication reason.",
  gateBlocked:
    "Automatic gate activation requires an uncontaminated passing evaluation report matching the domain and evaluator version.",
} as const;
