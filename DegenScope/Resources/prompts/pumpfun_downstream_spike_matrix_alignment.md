# Pump.fun 14d Downstream Spike Matrix Alignment

Implement a prompt-pack alignment pass after the accepted 11-14d Pump Intelligence bundle.

Do not ask another agent to execute `Resources/prompts/pumpfun_14d_success_oriented_full_bundle_implementation.md`; that prompt is the saved implementation brief/provenance for work already completed and verified in this workspace. Downstream prompt 15 and later prompts should consume the produced artifacts, especially `playground/out/pumpfun_flow_parser_completion/spike_report.json` and `playground/out/pumpfun_shadow_calibration_rollout/success_matrix.json`.

Update downstream prompt-pack files so later agents use the live 14d findings to implement production code instead of manually rediscovering Pump decisions. Prompt 15 must treat the Pump success matrix as the exact dependency handoff: use recorded policy/profile states, proof paths, blockers, and prompt-15 impact; do not infer broad Pump rollout, creator profile capability, ScopeTrade approval, or performance claims beyond that matrix.

Also update downstream spike prompts so every spike is a discovery-and-validation probe that aims to produce an actionable success-oriented hypothesis matrix. The matrix should favor verified implementation guidance over passive `DEFER` language and include enough evidence for the next production prompt to code from it: hypothesis or field, required evidence, action taken now, proof artifact, measured result, implementation decision/state, remaining blocker if any, and downstream impact. `DEFER`, `INCONCLUSIVE`, or `no_go` should be used only after bounded fixture/live/reference attempts are exhausted and must name the exact external blocker and affected downstream implementation surface.
