import type { Count } from "./types";
export const normalize = (s: string) =>
  s.toLocaleLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
const stops: Record<string, Set<string>> = {
  pt: new Set(
    "a o as os de da do das dos e é em no na nos nas um uma uns umas que para pra pro por com sem se eu tu ele ela eles elas você vocês vc vcs me te isso esse essa aqui ao ou não sim foi ser tá tô vai vou já mas como mais muito tem são meu sua seu".split(
      " ",
    ),
  ),
  en: new Set(
    "a an the is are was were be to for from in on at of and or that this it you your i we they he she my with not so have has but".split(
      " ",
    ),
  ),
  es: new Set(
    "el la los las de del y o a en un una que por para con sin se yo tú tu él ella es no sí como más mi su".split(
      " ",
    ),
  ),
};
const conversational =
  "agr agra qnd qdo hj dps dnv msm mt mto oq slk sla plmdds não nao nem até ate era eram foi fomos foram seja sejam sendo sido estar estou estamos esta estão estava estavam estou estaria estaria teria teria tem têm tinha tinham terá ter fazer faz faço fazem feito fazendo pode podem podia poderia deve devem deveria acho acha achar achando acredito parece sei sabe sabemos sabia saber quer quero queria querem querer falar fala falou falando dizer disse diz deixa deixar coisa coisas algo alguém alguem ninguém ninguem tudo nada todo toda todos todas outro outra outros outras mesmo mesma mesmos mesmas isso isto aquilo esse essa esses essas deste desse dele dela deles delas nesse nessa nisto nisso meu minha meus minhas teu tua seus suas nosso nossa nossos nossas você vocês voce voces comigo contigo aqui ali lá la aí ai onde quando porque pq porquê qual quais quanto quanta tantos tanto tanta tão tao bem bom boa boas bons melhor maior menor mais menos muito muita muitas muitos pouco pouca poucos poucas também tambem tb tbm tmb ainda agora hoje ontem amanhã amanha depois antes então entao assim só so sim já ja né ne neh neh pois pra pro prum numa num nos nas das dos pelo pela pelos pelas cada qualquer quaisquer algum alguma alguns algumas vai vão vao vou vamos bora vamo tava tavam tá ta tô to tou foi fui indo ficar fica ficou ficasse ficar ficar sem meio tipo tipo assim mano cara vei véi velho véio véio véi velho galera pessoal gente rapaz irmão irmao mds vdd verdade blz beleza obg obrigado obrigada ok okay opa oxe uai rs kkk kkkk haha hahaha".split(
    /\s+/,
  );
const boilerplate =
  "one two three null undefined true false none http https www com omitted omitido omitida oculto oculta media mídia mensagem mensagens editada editado apagada apagado arquivo anexado attached image video audio sticker img vid ptt opus jpg jpeg png webp".split(
    /\s+/,
  );
for (const [language, set] of Object.entries(stops))
  stops[language] = new Set(
    [...set, ...boilerplate, ...(language === "pt" ? conversational : [])].map(
      normalize,
    ),
  );
export function wordExclusions(
  names: string[] = [],
  custom: string[] = [],
): Set<string> {
  return new Set([...names.flatMap(tokens), ...custom.flatMap(tokens)]);
}
export function tokens(text: string): string[] {
  return (
    normalize(text.replace(/https?:\/\/\S+/gi, "")).match(/[\p{L}\p{N}]+/gu) ||
    []
  );
}
export const laughPattern =
  /\b(?:k{3,}|(?:ha){2,}h?|(?:he){2,}h?|(?:hi){2,}h?|(?:rs){2,}|(?:ja){2,}j?|lol|lmao)\b/gi;
export const profanity = new Set(
  "porra caralho merda foda foder puta puto pqp cu cacete fuck fucking shit".split(
    " ",
  ),
);
export function meaningful(
  words: string[],
  language: string,
  excluded: ReadonlySet<string> = new Set(),
): string[] {
  return words.filter(
    (w) =>
      w.length > 2 &&
      !stops[language]?.has(w) &&
      !excluded.has(w) &&
      /\p{L}/u.test(w) &&
      !/^(?:k{2,}|(?:ha){2,}h?|(?:he){2,}h?|(?:hi){2,}h?|(?:ja){2,}j?|(?:rs){1,}|lol|lmao)$/.test(
        w,
      ),
  );
}
export function emojis(text: string): string[] {
  return (
    text.match(
      /(?:\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*)/gu,
    ) || []
  );
}
export const increment = (
  map: Record<string, number>,
  key: string,
  value = 1,
) => {
  Object.defineProperty(map, key, {
    value: (Object.hasOwn(map, key) ? map[key] : 0) + value,
    writable: true,
    enumerable: true,
    configurable: true,
  });
};
export const counts = (map: Record<string, number>, max = Infinity): Count[] =>
  Object.entries(map)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, max);
export function longestStreak(days: string[]): number {
  let best = 0,
    run = 0,
    previous = 0;
  for (const day of [...days].sort()) {
    const time = Date.parse(day);
    run = time - previous === 86400000 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = time;
  }
  return best;
}
