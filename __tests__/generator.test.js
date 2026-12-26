import generator from '../src/generator.js';
import {placeholder as classes} from '../src/Class.js';
import {placeholder as races} from '../src/Race.js';

const noCustoms = {
  personalities: [],
  accents: [],
  appearences: [],
  equipment: [],
  abilities: [],
  races: [],
  classes: [],
};

const settings = {
  Class: 'Any',
  Race: 'Any',
  Equipment: 3,
  Level: 0,
  Personality: 2,
  Appearance: 2,
  customRate: 'normal',
};

const idsOf = traits => [
  'Any',
  ...traits.filter(t => t.Name !== 'None').map(t => t.Properties[0]),
];

describe('generator', () => {
  it.each(idsOf(classes))('creates %s characters at every level', Class => {
    [1, 2, 3, 4].forEach(Level => {
      for (let i = 0; i < 10; i++) {
        const text = generator({...settings, Class, Level}, noCustoms);
        expect(text).toMatch(/^Name:/);
        expect(text).not.toMatch(/undefined|NaN|\[object/);
      }
    });
  });

  it.each(idsOf(races))('creates level 0 %s characters', Race => {
    for (let i = 0; i < 20; i++) {
      const text = generator({...settings, Race}, noCustoms);
      expect(text).not.toMatch(/undefined|NaN|\[object/);
    }
  });
});
