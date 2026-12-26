// Филтър за прякори: мръсните думи не се виждат от другите. Хваща и писане с цифри, точки, повторени букви и смесена кирилица и латиница
const SAME = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 6: 'g', 7: 't', 8: 'b', 9: 'g', '@': 'a', $: 's', '!': 'i', '|': 'i', '€': 'e' };
const CYR = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'j', з: 'z', и: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's',
  т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sht', ъ: 'a', ь: '', ю: 'iu', я: 'ia', ы: 'i', э: 'e', ё: 'e',
};
const LOOK = { а: 'a', в: 'b', е: 'e', к: 'k', м: 'm', н: 'h', о: 'o', р: 'p', с: 'c', т: 't', у: 'y', х: 'x' }; // кирилица, която изглежда като латиница
// където и да е в името
const ANY =
  'fuck fuk fck shit bitch cunt nigga niger faggot fagot whore slut penis vagina pussy dildo porn rapist hitler jizz wank twat bastard asshole dickhead cocksuck blowjob retard ' +
  'kurva kurvi kurwa putka putki pedal pederas ebasi ebati ebach pizda pisda blyat bliat blyad mrasnik kopele lainar shibani shiban cigan';
// само като цяло име или цяла дума, защото ги има и в прилични думи
const WHOLE =
  'ass arse cum cock dick tit tits sex sexy fag gay homo anal anus hoe hore prick nig rape kill pedo nazi isis boner hui huy huiu dupe gaz guz guza suka laino chep maikati gei gey eba ebal mangal seks';
const squash = s => s.replace(/(.)\1+/g, '$1');
const any = [...new Set(ANY.split(/\s+/).filter(w => w.length > 2 && !['eba', 'gei', 'hui'].includes(w)).map(squash))],
  whole = new Set(WHOLE.split(' ').map(squash));
export function dirty(name) {
  const low = String(name).toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');
  for (const map of [CYR, LOOK]) {
    const s = [...low].map(c => SAME[c] ?? map[c] ?? c).join('');
    if (s.split(/[^a-z]+/).some(w => whole.has(squash(w)))) return true;
    if (/k{3}/.test(s)) return true;
    const all = squash(s.replace(/[^a-z]/g, ''));
    if (whole.has(all) || any.some(w => all.includes(w))) return true;
  }
  return false;
}
export const LONG = 10;
// Прякор за пред другите: почистен, а ако е празен или мръсен, с номер
export function nick(name, no = 0) {
  const s = [...String(typeof name === 'string' ? name : '').replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, LONG).join('').trim();
  return s && !dirty(s) ? s : 'Racer ' + (1000 + (Math.abs(no) % 9000));
}
