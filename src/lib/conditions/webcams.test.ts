import { describe, expect, it } from 'vitest';
import { MOCK_SPOTS } from '../mocks/spots';
import { getSpotWebcam, isSafeHttpUrl } from './webcams';

describe('webcams — résolution et validation des liens webcam', () => {
  it('accepte uniquement les URL http(s) valides', () => {
    expect(isSafeHttpUrl('https://www.viewsurf.com/test')).toBe(true);
    expect(isSafeHttpUrl('http://example.com/cam')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('pas-une-url')).toBe(false);
  });

  it('fournit un lien webcam pour chacun des 8 spots de référence', () => {
    for (const spot of MOCK_SPOTS) {
      const cam = getSpotWebcam(spot);
      expect(cam).not.toBeNull();
      expect(cam!.url.startsWith('https://')).toBe(true);
    }
  });

  it('donne priorité à spot.webcamUrl si elle est valide, sinon bascule sur le repli', () => {
    const custom = getSpotWebcam({ ...MOCK_SPOTS[0], webcamUrl: 'https://cam.example.fr/biarritz' });
    expect(custom?.url).toBe('https://cam.example.fr/biarritz');
    expect(custom?.provider).toBe('Lien direct');

    const unsafe = getSpotWebcam({ ...MOCK_SPOTS[0], webcamUrl: 'javascript:void(0)' });
    expect(unsafe?.provider).toBe('Viewsurf');

    const unknown = getSpotWebcam({ id: 'spot-inconnu', name: 'Inconnu', city: 'Test', lat: 45, lon: -1 });
    expect(unknown).toBeNull();
  });
});
