import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LandingPage } from '../src/components/LandingPage';
import { shouldShowLanding } from '../src/routes';

describe('the JustOne entry point', () => {
  it('introduces the product on the public home page', () => {
    expect(shouldShowLanding('/', null)).toBe(true);
  });

  it('opens Discover directly for app links and Circle invite recipients', () => {
    expect(shouldShowLanding('/app', null)).toBe(false);
    expect(shouldShowLanding('/', 'Maria')).toBe(false);
  });

  it('explains the daily limit and links straight to the feed before the preview loads', () => {
    const html = renderToStaticMarkup(<LandingPage />);

    expect(html).toContain('one pick per day');
    expect(html).toContain('href="/app"');
    expect(html).toContain('href="#how-it-works"');
  });
});
