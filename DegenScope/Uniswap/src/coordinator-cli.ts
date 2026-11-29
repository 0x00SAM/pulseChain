export type CoordinatorCliArgs = {
  config?: string
  handoff?: string
  confirmLive?: boolean
}

export function assertAutomaticCoordinatorArgs(args: CoordinatorCliArgs): void {
  if (!args.config) throw new Error('Automatic coordinator requires --config')
}

export function assertManualCoordinatorArgs(args: CoordinatorCliArgs): void {
  if (!args.handoff || !args.config) throw new Error('Manual coordinator requires --handoff and --config')
}
