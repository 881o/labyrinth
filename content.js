"use strict";

/* 偽ページの文章・リンク生成 */
var TOPICS = [
  { name: "家庭菜園", words: ["土づくり", "堆肥", "水やり", "日当たり", "苗", "収穫", "害虫対策", "プランター"],
    titles: ["初心者でも失敗しない{n}の基本と季節ごとの手入れ", "{n}を始める前に知っておきたい7つのポイント", "プロが教える{n}のコツ：{w}を制する者が畑を制す"] },
  { name: "料理", words: ["下ごしらえ", "火加減", "出汁", "盛り付け", "旬の食材", "保存方法", "味付け", "食感"],
    titles: ["毎日の食卓が変わる{n}の考え方", "{n}の基本を徹底解説：{w}が決め手になる理由", "忙しい人のための{n}時短テクニック集"] },
  { name: "旅行", words: ["モデルコース", "穴場スポット", "移動手段", "宿泊先", "地元グルメ", "旅程", "持ち物", "予算"],
    titles: ["週末に行ける{n}の楽しみ方ガイド", "{n}で外せない場所まとめ：{w}を中心に巡る", "初めての{n}で後悔しないための完全ガイド"] },
  { name: "プログラミング", words: ["設計", "デバッグ", "リファクタリング", "テスト", "パフォーマンス", "可読性", "自動化", "型"],
    titles: ["{n}の現場で効く実践テクニック", "{w}から考える{n}の設計論", "{n}のよくある落とし穴と回避法まとめ"] },
  { name: "健康", words: ["睡眠", "ストレッチ", "姿勢", "栄養バランス", "水分補給", "休息", "歩数", "呼吸"],
    titles: ["無理なく続く{n}の習慣化ガイド", "{w}を見直すだけで変わる{n}の話", "専門家に聞く{n}の新常識"] },
  { name: "歴史", words: ["交易路", "城下町", "職人", "祭り", "古文書", "街道", "港町", "年貢"],
    titles: ["{n}の歩き方：{w}に残る物語を辿る", "教科書に載らない{n}の裏側", "{w}から読み解く{n}の社会"] }
];
var SENT_A = [
  "そもそも{w}というのは、一見すると単純なようでいて、実は奥の深いテーマです。",
  "多くの人が見落としがちなのが、{w}の重要性です。これを押さえるかどうかで結果は大きく変わります。",
  "結論から言えば、{w}を意識することが第一歩になります。焦らず、順を追って進めましょう。",
  "一方で、{w}ばかりに気を取られると全体のバランスを崩すこともあります。注意が必要です。",
  "経験者ほど{w}の大切さを口にします。基本を軽んじない姿勢こそが上達への近道なのです。",
  "最近では{w}に関する考え方もアップデートされてきました。昔ながらの方法とどう違うのか見ていきましょう。",
  "{w}については諸説ありますが、ここでは実践的な観点から整理してみます。",
  "大事なのは{w}を「なんとなく」で済ませないことです。小さな工夫の積み重ねが差を生みます。"
];
var SENT_B = [
  "具体的には、まず現状を把握し、無理のない範囲で計画を立てることが推奨されます。",
  "たとえば週に一度、短時間でも見直しの時間を取るだけで、状況は着実に改善していきます。",
  "また、記録を残しておくことも有効です。後から振り返ることで、自分なりの傾向が見えてきます。",
  "道具や環境を整えることも忘れてはいけません。準備の質が、そのまま成果の質に直結します。",
  "周囲の事例を参考にするのも良い方法です。ただし、そのまま真似るのではなく自分流に調整しましょう。",
  "失敗しても悲観する必要はありません。むしろ失敗のパターンを知ることが次への財産になります。"
];
var SLUGS = ["guide", "column", "note", "tips", "story", "lab", "archive", "journal", "manual", "diary", "report", "essay"];

function rnd(n) { return Math.floor(Math.random() * n); }
function pick(a) { return a[rnd(a.length)]; }
function fill(tpl, topic) {
  return tpl.replace(/\{n\}/g, topic.name).replace(/\{w\}/g, pick(topic.words));
}
function makeSentence(topic) {
  var s = pick(Math.random() < 0.55 ? SENT_A : SENT_B);
  return s.replace(/\{w\}/g, pick(topic.words));
}
function makePage(depth) {
  var topic = pick(TOPICS);
  var title = fill(pick(topic.titles), topic);
  var paras = [];
  for (var i = 0; i < 3; i++) {
    var p = "";
    var n = 2 + rnd(2);
    for (var j = 0; j < n; j++) p += makeSentence(topic);
    paras.push(p);
  }
  var linkCount = 5 + rnd(4);
  var links = [];
  for (var k = 0; k < linkCount; k++) {
    var lt = pick(TOPICS);
    links.push({
      text: fill(pick(lt.titles), lt),
      path: "/" + pick(SLUGS) + "/" + (1000 + rnd(9000)) + "-" + pick(SLUGS)
    });
  }
  return { title: title, topic: topic, paras: paras, links: links, depth: depth };
}
