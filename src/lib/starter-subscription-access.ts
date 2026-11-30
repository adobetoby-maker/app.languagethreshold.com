/** A production starter never borrows the development/demo entitlement. */
export function developmentDemoAccess(development: boolean, flag: string | undefined): boolean {
  return development && flag !== "false";
}
/** A resolved entitlement belongs to one current signed-in account only. */
export function scopedPaidAccess(input: {
  actor: string | null;
  resolvedActor: string | null;
  authLoading: boolean;
  loading: boolean;
  active: boolean;
}): boolean {
  return (
    !!input.actor &&
    input.actor === input.resolvedActor &&
    !input.authLoading &&
    !input.loading &&
    input.active
  );
}
