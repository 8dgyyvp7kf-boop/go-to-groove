import { describe, expect, it } from 'vitest';
import { photonAddress } from './location';

describe('free address search', () => {
  it('writes a US street address on one line', () => {
    expect(photonAddress({ name: 'The Echo', housenumber: '1822', street: 'West Sunset Boulevard', city: 'Los Angeles', state: 'California', postcode: '90026', country: 'United States', countrycode: 'US' }))
      .toEqual({ label: 'The Echo', address: 'The Echo, 1822 West Sunset Boulevard, Los Angeles, California 90026' });
  });
  it('uses the street when there is no place name', () => {
    expect(photonAddress({ housenumber: '200', street: 'North Grand Avenue', city: 'Los Angeles', state: 'California', countrycode: 'US' }).label).toBe('200 North Grand Avenue');
  });
  it('adds the country outside the US', () => {
    expect(photonAddress({ street: 'Rue de Rivoli', city: 'Paris', country: 'France', countrycode: 'FR' }).address).toBe('Rue de Rivoli, Paris, France');
  });
});
