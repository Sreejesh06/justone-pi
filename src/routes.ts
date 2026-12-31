export const APP_PATH = '/app';

export function shouldShowLanding(pathname: string, circleRef: string | null): boolean {
  return pathname === '/' && !circleRef;
}
