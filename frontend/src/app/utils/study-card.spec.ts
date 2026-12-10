import { otherMeanings } from './study-card';

describe('study cards', () => {
  it("lists an acronym's other official meanings from its comparison", () => {
    const variants = [{
      title: 'MAC has three meanings (context decides)',
      items: [
        { name: 'Mandatory Access Control', detail: '' }, { name: 'Media Access Control', detail: '' },
        { name: 'Message Authentication Code', detail: '' }, { name: 'How to tell which', detail: '' },
      ],
    }];
    expect(otherMeanings('Mandatory Access Control', variants)).toEqual(['Media Access Control', 'Message Authentication Code']);
    expect(otherMeanings('Advanced Encryption Standard', [{ title: 'AES key sizes', items: [{ name: 'AES-128', detail: '' }] }])).toEqual([]);
    expect(otherMeanings('Advanced Encryption Standard', undefined)).toEqual([]);
  });
});
