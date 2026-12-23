/** Health Connect solo existe en Android. */
export type HealthStatus = 'ready' | 'update' | 'unavailable';
export const healthStatus = async (): Promise<HealthStatus> => 'unavailable';
export const hasStepsPermission = async () => false;
export const askStepsPermission = async () => false;
export const openHealthSettings = () => undefined;
export const readDailySteps = async (_from: string): Promise<{ date: string; steps: number }[]> => [];
