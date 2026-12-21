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
const portuguese = `
quem que quê qual quais cujo cuja onde aonde donde como quando quanto quantos quantas porque porquê pq pq? por que
eu tu ele ela nós nos vós vos eles elas mim ti si comigo contigo consigo conosco convosco lhe lhes o a os as lo la los las
meu minha meus minhas teu tua teus tuas seu sua seus suas nosso nossa nossos nossas dele dela deles delas
este esta estes estas esse essa esses essas aquele aquela aqueles aquelas isto isso aquilo neste nesta nesse nessa
naquele naquela naquilo deste desta desse dessa daquele daquela daquilo àquele àquela
de da do das dos em no na nos nas num numa nuns numas dum duma ao aos à às pelo pela pelos pelas por para pra pro pras pros
com sem sob sobre entre até ate desde contra perante após apos durante mediante conforme segundo exceto salvo tirando
e ou mas porém porem todavia contudo entretanto logo pois portanto então entao senão senao nem também tambem
se caso embora apesar enquanto conforme quanto tanto tão tao mais menos muito muita muitos muitas pouco pouca poucos poucas
bem mal melhor pior maior menor mesmo mesma mesmos mesmas outro outra outros outras todo toda todos todas tudo nada
algum alguma alguns algumas nenhum nenhuma nenhuns nenhumas cada qualquer quaisquer vários varios várias varias certo certa
dia dias noite noites tarde tardes manhã manha manhãs hora horas minuto minutos segundo segundos semana semanas mes mês meses ano anos
hoje ontem amanhã amanha agora antes depois logo cedo tarde sempre nunca jamais ainda já ja quase talvez apenas somente só so
aqui aí ai ali lá la cá ca acolá dentro fora perto longe cima baixo frente trás tras atrás atras junto lado
sim não nao né ne nao? tá ta tô to tou ok okay oi olá ola eae eai eaí iae fala salve opa oie oii oiii tchau
ser sou és é somos são era eras éramos eram fui foi fomos foram seja sejam seria seriam sendo sido será serão
estar estou está estás estamos estão estava estavas estávamos estavam esteve estive estiveram esteja estejam estaria estando estado
ter tenho tens tem temos têm tinha tinhas tínhamos tinham tive teve tivemos tiveram tenha tenham teria teriam tendo tido terá terão
haver há hei houve havia haja haverá
fazer faço faz fazes fazemos fazem fazia faziam fiz fez fizemos fizeram faça façam faria fazendo feito feita farei fará
ir vou vai vais vamos vão ia iam fui foi fomos foram vá vão iria indo ido irei irá
poder posso pode podes podemos podem podia podiam pude pôde puderam possa possam poderia poderiam podendo
querer quero quer queres queremos querem queria queriam quis quiseram queira querendo
dizer digo diz dizem disse disseram diga dizendo dito falar falo fala falam falei falou falaram falando falei
ver vejo vê vemos veem via vi viu vimos viram veja vendo visto olhar olha olhei olhou
dar dou dá damos dão dava dei deu demos deram dê dando dado
saber sei sabe sabemos sabem sabia soube saiba sabendo
ficar fico fica ficam fiquei ficou ficaram fique ficando ficaria
achar acho acha achamos acham achei achou achando
deixar deixo deixa deixei deixou deixe
vir venho vem vêm vinha vim veio vieram venha vindo
pegar pego pega peguei pegou pegando passar passo passa passei passou passando chegar chego chega cheguei chegou
colocar coloca coloquei botar bota botei mandar mando manda mandei mandou mandando
precisar preciso precisa precisamos precisam precisava
gostar gosto gosta gostei gostou
parecer parece parecia pensar penso pensa pensei pensou
coisa coisas negócio negocio parada treco jeito vez vezes tipo tipos parte lugar
gente pessoal galera povo cara mano mana vei véi velho veio brother bro mermão mermao parça parca
cê ce vc vcs voce você vocês voces tu teu
kd cadê cade qnd qdo qd qto qnt tbm tb tmb msm mto mt mtos mta hj ontem amn dps dpss dnv vlw vlwww valeu obg obrigado obrigada
pfv pfvr pf plz por favor sla slk sei la tipo assim aham uhum hum hmm hmmm ah ahh ahhh eh oh oxe uai eita vixe nossa
fazendo tendo sendo estando indo vindo dando
la lá ae aê e ai sabe sabes viu entendeu entendi
`;
const boilerplate =
  "one two three null undefined true false none http https www com omitted omitido omitida oculto oculta media mídia mensagem mensagens editada editado apagada apagado arquivo anexado attached image video audio sticker img vid ptt opus jpg jpeg png webp".split(
    /\s+/,
  );
for (const [language, set] of Object.entries(stops))
  stops[language] = new Set(
    [
      ...set,
      ...boilerplate,
      ...(language === "pt"
        ? [...conversational, ...portuguese.split(/\s+/).filter(Boolean)]
        : []),
    ].map(normalize),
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
