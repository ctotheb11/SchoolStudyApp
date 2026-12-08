/* Math Stars lessons: one short lesson per skill (TEKS code), aimed at what the child got wrong.
   Loaded after questions.js and before app.js; uses its picture helpers (fracBar, numberLine, clockSVG,
   gridRect, labeledRect, barGraph, coinSVG, billSVG, vertical, fracHTML) when a lesson is opened.

   Lesson shape: { id, teks: [codes it teaches], topics: [question topics to practice from],
                   icon, title, cat (STAAR category 1-4), screens: () => [html, ...] } */
"use strict";

const tip = (t) => `<div class="tip">💡 ${t}</div>`;
const ex = (t) => `<div class="ex">${t}</div>`;
const say = (t) => `<p class="say">${t}</p>`;
const placeChart = (n) => {
  const names = ["ten thousands", "thousands", "hundreds", "tens", "ones"];
  const d = String(n).padStart(5, " ").split("");
  return `<table class="pv"><tr>${names.map((x) => `<th>${x}</th>`).join("")}</tr><tr>${d.map((x) => `<td>${x.trim()}</td>`).join("")}</tr></table>`;
};

const LESSONS = [
  /* ---------------- Numbers & fractions ---------------- */
  {
    id: "placevalue", teks: ["3.2A", "3.2B"], topics: ["place"], icon: "🔢", cat: 1, title: "Place Value: What Is a Digit Worth?",
    screens: () => [
      say("Every digit has a <b>place</b>. The place tells you what the digit is <b>worth</b>.") + placeChart(47215) +
        say("In <b>47,215</b> the 7 is in the <b>thousands</b> place, so it is worth <b>7,000</b>."),
      say("<b>Expanded form</b> breaks a number into what each digit is worth:") +
        ex("47,215 = 40,000 + 7,000 + 200 + 10 + 5") +
        say("Going back is easy: add the parts together.") +
        ex("30,000 + 4,000 + 500 + 6 = <b>34,506</b>") +
        tip("No tens? Put a <b>0</b> in the tens place so the other digits stay in the right spot."),
    ],
  },
  {
    id: "compare", teks: ["3.2D"], topics: ["place"], icon: "⚖️", cat: 1, title: "Comparing and Ordering Numbers",
    screens: () => [
      say("To compare two numbers, line them up and look at the digits <b>from left to right</b>.") +
        ex("34,<b>5</b>12<br>34,<b>2</b>15") +
        say("Ten thousands: 3 = 3. Thousands: 4 = 4. Hundreds: <b>5 &gt; 2</b>. Stop! So <b>34,512 &gt; 34,215</b>."),
      say("The open mouth of <b>&gt;</b> or <b>&lt;</b> always eats the <b>bigger</b> number.") +
        ex("9 &gt; 4 &nbsp;&nbsp;&nbsp; 4 &lt; 9") +
        say("To put numbers in order from <b>least to greatest</b>, find the smallest first, then the next smallest, and so on.") +
        tip("A number with more digits is bigger: 10,000 is bigger than 9,999."),
    ],
  },
  {
    id: "evenodd", teks: ["3.4I"], topics: ["place"], icon: "🔀", cat: 1, title: "Even and Odd Numbers",
    screens: () => [
      say("An <b>even</b> number can be split into 2 equal groups with nothing left over. An <b>odd</b> number always has 1 left over.") +
        ex("8 = 4 + 4 → even &nbsp;&nbsp; 7 = 3 + 3 + <b>1</b> → odd"),
      say("For big numbers you only need to look at the <b>ones digit</b>.") +
        ex("Ends in <b>0, 2, 4, 6, 8</b> → even<br>Ends in <b>1, 3, 5, 7, 9</b> → odd") +
        ex("57<b>4</b> → even &nbsp;&nbsp; 22<b>9</b> → odd") +
        tip("Ignore the other digits. 999,99<b>8</b> is even!"),
    ],
  },
  {
    id: "fracparts", teks: ["3.3C"], topics: ["frac"], icon: "🍕", cat: 1, title: "Fractions: Parts of a Whole",
    screens: () => [
      say("A fraction tells how many <b>equal parts</b> of a whole you have.") + fracBar(3, 4) +
        say(`The whole has <b>4</b> equal parts. <b>3</b> are shaded. So ${fracHTML("3/4")} is shaded.`),
      say(`The <b>bottom</b> number (denominator) = how many equal parts in all.<br>The <b>top</b> number (numerator) = how many parts we are talking about.`) +
        fracBar(1, 3) + ex(`1 part shaded out of 3 → ${fracHTML("1/3")}`) +
        tip("Count ALL the parts for the bottom number, not just the empty ones."),
    ],
  },
  {
    id: "fracline", teks: ["3.3A"], topics: ["frac"], icon: "📏", cat: 1, title: "Fractions on a Number Line",
    screens: () => [
      say("The space from <b>0 to 1</b> is one whole. Count the <b>spaces</b> (jumps), not the tick marks!") + numberLine(4, 3) +
        say(`There are <b>4</b> equal spaces between 0 and 1, so each jump is ${fracHTML("1/4")}.`),
      say(`Point P is <b>3</b> jumps from 0. So P = ${fracHTML("3/4")}.`) +
        tip("Tick marks are always 1 more than the spaces. 5 tick marks = 4 spaces = fourths."),
    ],
  },
  {
    id: "fracequiv", teks: ["3.3F"], topics: ["frac"], icon: "🟰", cat: 1, title: "Equivalent Fractions",
    screens: () => [
      say("<b>Equivalent</b> fractions are different names for the <b>same amount</b>.") +
        fracBar(1, 2) + fracBar(2, 4) + fracBar(4, 8) +
        ex(`${fracHTML("1/2")} = ${fracHTML("2/4")} = ${fracHTML("4/8")}`),
      say("Look at the bars: the shaded part is the same size even though the pieces are different.") +
        ex(`${fracHTML("1/3")} = ${fracHTML("2/6")} &nbsp;&nbsp; ${fracHTML("3/4")} = ${fracHTML("6/8")}`) +
        tip("If you cut every piece in half, you get twice as many pieces, and the shaded amount stays the same."),
    ],
  },
  {
    id: "fraccompare", teks: ["3.3H"], topics: ["frac"], icon: "🔍", cat: 1, title: "Comparing Fractions",
    screens: () => [
      say("<b>Same bottom number?</b> The pieces are the same size. Compare the top numbers.") +
        fracBar(5, 8) + fracBar(3, 8) + ex(`${fracHTML("5/8")} &gt; ${fracHTML("3/8")}`),
      say("<b>Same top number?</b> Look at the bottom. A <b>bigger</b> bottom number means <b>smaller</b> pieces!") +
        fracBar(1, 3) + fracBar(1, 6) + ex(`${fracHTML("1/3")} &gt; ${fracHTML("1/6")}`) +
        tip("Would you rather share a pizza with 3 people or 6 people? Fewer people = bigger slices."),
    ],
  },

  /* ---------------- Computation & algebra ---------------- */
  {
    id: "multfacts", teks: ["3.4F"], topics: ["mul"], icon: "✖️", cat: 2, title: "Multiplication Fact Tricks",
    screens: () => [
      say("<b>4 × 6</b> means 4 groups of 6. You can skip count: 6, 12, 18, <b>24</b>.") +
        ex("× 2 → double it &nbsp; (2 × 8 = 8 + 8 = 16)<br>× 4 → double, then double again &nbsp; (4 × 7: 14, <b>28</b>)<br>× 5 → ends in 0 or 5 &nbsp; (5 × 7 = <b>35</b>)<br>× 10 → put a 0 on the end &nbsp; (10 × 6 = <b>60</b>)"),
      say("More tricks:") +
        ex("× 9 → times 10, then take one group away &nbsp; (9 × 6 = 60 − 6 = <b>54</b>)<br>× 0 = 0 &nbsp;&nbsp; × 1 = the same number<br>Order doesn't matter: 3 × 8 = 8 × 3") +
        tip("Stuck on a hard one? Use one you know: 7 × 8 = 5 × 8 (40) + 2 × 8 (16) = <b>56</b>."),
    ],
  },
  {
    id: "mult2digit", teks: ["3.4G"], topics: ["mul"], icon: "🧮", cat: 2, title: "Multiplying a 2-Digit Number",
    screens: () => [
      say("To do <b>23 × 4</b>, break 23 into <b>tens</b> and <b>ones</b>: 20 + 3.") +
        ex("20 × 4 = <b>80</b><br>3 × 4 = <b>12</b><br>80 + 12 = <b>92</b>"),
      say("Try <b>36 × 5</b>:") + ex("30 × 5 = 150<br>6 × 5 = 30<br>150 + 30 = <b>180</b>") +
        tip("Tens times a number: do the fact, then add a 0. 30 × 5 → 3 × 5 = 15 → 150."),
    ],
  },
  {
    id: "division", teks: ["3.4J"], topics: ["div"], icon: "➗", cat: 2, title: "Division Is Multiplication Backward",
    screens: () => [
      say("<b>24 ÷ 6</b> asks: 6 times <b>what</b> makes 24?") +
        ex("6 × <b>4</b> = 24, so 24 ÷ 6 = <b>4</b>") +
        say("It also means sharing 24 things into 6 equal groups. Each group gets 4."),
      say("Multiplication and division are a <b>fact family</b>:") +
        ex("3 × 7 = 21 &nbsp;&nbsp; 7 × 3 = 21<br>21 ÷ 3 = 7 &nbsp;&nbsp; 21 ÷ 7 = 3") +
        tip("If you know your times tables, you already know division!"),
    ],
  },
  {
    id: "missing", teks: ["3.5D"], topics: ["mul", "div"], icon: "❓", cat: 2, title: "Finding the Missing Number",
    screens: () => [
      say("Sometimes the box is in the middle: <b>4 × ? = 28</b>.") +
        say("Ask yourself: 4 times <b>what</b> is 28? Count by 4s: 4, 8, 12, 16, 20, 24, 28. That's <b>7</b> jumps.") +
        ex("4 × <b>7</b> = 28"),
      say("For division, <b>36 ÷ ? = 9</b> asks: 36 split into how many groups gives 9 in each?") +
        ex("9 × <b>4</b> = 36, so 36 ÷ <b>4</b> = 9") +
        tip("Check your answer by putting it in the box and doing the problem."),
    ],
  },
  {
    id: "addsub", teks: ["3.4A"], topics: ["addsub"], icon: "➕", cat: 2, title: "Adding and Subtracting to 1,000",
    screens: () => [
      say("Line up the digits by place. Start with the <b>ones</b>.") + vertical(347, "+", 285) +
        ex("Ones: 7 + 5 = 12 → write 2, carry 1 ten<br>Tens: 4 + 8 + 1 = 13 → write 3, carry 1 hundred<br>Hundreds: 3 + 2 + 1 = 6 → <b>632</b>"),
      say("Subtracting: if the top digit is smaller, <b>borrow</b> (regroup) from the next place.") + vertical(523, "−", 168) +
        ex("Ones: 3 − 8? Borrow a ten → 13 − 8 = 5<br>Tens: 1 − 6? Borrow a hundred → 11 − 6 = 5<br>Hundreds: 4 − 1 = 3 → <b>355</b>") +
        tip("Check subtraction by adding: 355 + 168 should equal 523."),
    ],
  },
  {
    id: "rounding", teks: ["3.4B"], topics: ["round"], icon: "🎯", cat: 2, title: "Rounding and Estimating",
    screens: () => [
      say("To round to the nearest <b>ten</b>, look at the <b>ones</b> digit.") +
        ex("0–4 → round <b>down</b> &nbsp;&nbsp; 5–9 → round <b>up</b>") +
        ex("34<b>7</b> → 7 is 5 or more → <b>350</b><br>34<b>2</b> → 2 is less than 5 → <b>340</b>"),
      say("To round to the nearest <b>hundred</b>, look at the <b>tens</b> digit.") +
        ex("3<b>4</b>7 → 4 is less than 5 → <b>300</b><br>3<b>6</b>2 → 6 is 5 or more → <b>400</b>") +
        say("To <b>estimate</b>, round each number first, then add or subtract.") +
        ex("347 + 218 → 300 + 200 = about <b>500</b>") +
        tip("Underline the place you're rounding to, then look one digit to the right."),
    ],
  },
  {
    id: "money", teks: ["3.4C"], topics: ["money"], icon: "💵", cat: 2, title: "Counting Coins and Bills",
    screens: () => [
      `<div class="money">${billSVG(1)}${coinSVG("q")}${coinSVG("d")}${coinSVG("n")}${coinSVG("p")}</div>` +
        ex("Dollar bill = 100¢ &nbsp; Quarter = 25¢<br>Dime = 10¢ &nbsp; Nickel = 5¢ &nbsp; Penny = 1¢"),
      say("Count the <b>biggest</b> first, then keep counting on.") +
        `<div class="money">${billSVG(1)}${coinSVG("q")}${coinSVG("q")}${coinSVG("d")}${coinSVG("p")}${coinSVG("p")}</div>` +
        ex("$1.00 → $1.25 → $1.50 → $1.60 → $1.61 → <b>$1.62</b>") +
        tip("Quarters count like this: 25, 50, 75, 100."),
    ],
  },
  {
    id: "moneysmarts", teks: ["3.9A", "3.9B", "3.9C", "3.9D", "3.9E", "3.9F"], topics: ["money"], icon: "🐷", cat: 4, title: "Money Smarts",
    screens: () => [
      ex("<b>Income</b>: money you earn by working (like walking dogs).<br><b>Saving</b>: keeping money to use later.<br><b>Spending</b>: using money to buy things.<br><b>Charitable giving</b>: giving money to help others."),
      ex("<b>Planned spending</b>: buying what you decided on before.<br><b>Unplanned spending</b>: buying something you didn't plan to.<br><b>Borrowing</b>: using someone else's money and paying it back.<br><b>Giving something up</b>: when you pick one thing, you give up the other thing you could have had.") +
        tip("Learning new skills can help people earn more income."),
    ],
  },
  {
    id: "word1", teks: ["3.4K"], topics: ["word"], icon: "📖", cat: 2, title: "Word Problems: × or ÷?",
    screens: () => [
      say("Read the problem and ask: are there <b>equal groups</b>?") +
        ex("Know the groups and how many in each → <b>multiply</b><br>5 boxes with 6 crayons each → 5 × 6 = <b>30</b>"),
      ex("Know the total and need to <b>share equally</b> → <b>divide</b><br>24 stickers shared by 4 friends → 24 ÷ 4 = <b>6</b> each") +
        tip("Key words: \"each\", \"every\", \"equal groups\", \"shared equally\"."),
    ],
  },
  {
    id: "word2", teks: ["3.5A"], topics: ["word"], icon: "🪜", cat: 2, title: "Two-Step Word Problems",
    screens: () => [
      say("Some problems need <b>two steps</b>. Solve the first part, then use that answer for the second part.") +
        ex("Leo buys 3 packs of 8 pencils, then gives away 5.<br>Step 1: 3 × 8 = <b>24</b> pencils<br>Step 2: 24 − 5 = <b>19</b> pencils left"),
      say("Ask: what happens <b>first</b>? What happens <b>next</b>?") +
        ex("\"in all\", \"total\", \"more\" → often add<br>\"left\", \"fewer\", \"how many more\" → often subtract") +
        tip("Draw a quick picture or strip diagram if you get stuck."),
    ],
  },
  {
    id: "iotable", teks: ["3.5E"], topics: ["word"], icon: "📋", cat: 2, title: "Input-Output Tables",
    screens: () => [
      say("A table follows a <b>rule</b>. Find what happens to every In number to get its Out number.") +
        `<table class="iotable"><tr><th>In</th><th>Out</th></tr><tr><td>1</td><td>4</td></tr><tr><td>2</td><td>8</td></tr><tr><td>5</td><td>20</td></tr></table>` +
        say("1 → 4, 2 → 8, 5 → 20. Each Out is the In <b>× 4</b>."),
      say("Test your rule on <b>every</b> row. Then use it on the missing one.") +
        ex("Rule \"+ 7\": 3 → 10, 6 → 13, 9 → <b>16</b>") +
        tip("Try adding first. If adding doesn't work for every row, try multiplying."),
    ],
  },

  /* ---------------- Geometry & measurement ---------------- */
  {
    id: "shapes", teks: ["3.6A", "3.6B"], topics: ["geo"], icon: "🧊", cat: 3, title: "Shapes and Solids",
    screens: () => [
      say("Solid figures have <b>faces</b> (flat sides), <b>edges</b> (where faces meet) and <b>vertices</b> (corners).") +
        ex("Cube: 6 faces, 12 edges, 8 vertices<br>Rectangular prism: 6 faces<br>Triangular prism: 5 faces<br>Square pyramid: 5 faces, 5 vertices<br>Cylinder: 2 flat circle faces &nbsp; Sphere: no flat faces"),
      say("A <b>quadrilateral</b> is any flat shape with <b>4 sides</b>.") +
        ex("Square: 4 equal sides + 4 right angles<br>Rectangle: 4 right angles<br>Rhombus: 4 equal sides<br>Trapezoid: exactly 1 pair of parallel sides") +
        tip("Triangle = 3 sides, pentagon = 5, hexagon = 6, octagon = 8."),
    ],
  },
  {
    id: "area", teks: ["3.6C"], topics: ["geo"], icon: "🟪", cat: 3, title: "Area of a Rectangle",
    screens: () => {
      const cells = [];
      for (let x = 0; x < 5; x++) for (let y = 0; y < 3; y++) cells.push([x, y]);
      return [
        say("<b>Area</b> is how many square units cover a shape.") + gridRect(5, 3, cells) +
          say("You could count all 15 squares, or see <b>3 rows of 5</b>: 3 × 5 = <b>15</b> square units."),
        say("For a rectangle: <b>area = length × width</b>.") + labeledRect(7, 4) + ex("7 × 4 = <b>28</b> square units") +
          tip("Area is in <b>square</b> units because you are counting squares."),
      ];
    },
  },
  {
    id: "areaL", teks: ["3.6D"], topics: ["geo"], icon: "🧩", cat: 3, title: "Area of Shapes Made of Rectangles",
    screens: () => {
      const cells = [];
      for (let x = 0; x < 3; x++) for (let y = 0; y < 5; y++) cells.push([x, y]);
      for (let x = 3; x < 6; x++) for (let y = 3; y < 5; y++) cells.push([x, y]);
      return [
        say("An L-shape is two rectangles stuck together.") + gridRect(6, 5, cells),
        say("<b>Split it</b> into two rectangles, find each area, then <b>add</b>.") +
          ex("Tall part: 3 × 5 = 15<br>Bottom part: 3 × 2 = 6<br>15 + 6 = <b>21</b> square units") +
          tip("Don't count the overlap twice. Draw one line to split the shape."),
      ];
    },
  },
  {
    id: "perimeter", teks: ["3.7B"], topics: ["geo"], icon: "📐", cat: 3, title: "Perimeter",
    screens: () => [
      say("<b>Perimeter</b> is the distance <b>around</b> a shape. Add up all the sides.") + labeledRect(8, 3) +
        ex("8 + 3 + 8 + 3 = <b>22</b> units"),
      say("Missing side? A rectangle's opposite sides are equal.") +
        ex("Perimeter 20, length 6.<br>6 + 6 = 12. 20 − 12 = 8 left for two widths.<br>8 ÷ 2 = <b>4</b>") +
        tip("Perimeter goes <b>around</b> (like a fence). Area <b>covers</b> (like a rug)."),
    ],
  },
  {
    id: "volweight", teks: ["3.7E"], topics: ["geo"], icon: "⚖️", cat: 3, title: "Liquid Volume or Weight?",
    screens: () => [
      say("<b>Liquid volume</b> is how much liquid something holds: juice, milk, water in a tub.") +
        say("<b>Weight</b> is how heavy something is: a puppy, a bag of apples, a backpack."),
      ex("Can you pour it? → liquid volume<br>Would you put it on a scale? → weight") +
        tip("A pitcher holds juice (volume). A bag of apples is heavy (weight)."),
    ],
  },
  {
    id: "time", teks: ["3.7C"], topics: ["time"], icon: "⏱️", cat: 3, title: "How Much Time?",
    screens: () => [
      say("To find when something <b>ends</b>, count on from the start time.") + clockSVG(4, 15) +
        ex("Starts at 4:15 and lasts 35 minutes.<br>4:15 + 30 min = 4:45. 4:45 + 5 min = <b>4:50</b>"),
      say("To find <b>how long</b>, count from the start to the end.") +
        ex("2:10 to 2:55 → 2:10 to 2:50 is 40 min, plus 5 → <b>45 minutes</b>") +
        say("To combine events, add the minutes: 15 min + 30 min = <b>45 minutes</b>.") +
        tip("Count by 5s on the clock: each number is 5 minutes."),
    ],
  },

  /* ---------------- Data ---------------- */
  {
    id: "graphs", teks: ["3.8A"], topics: ["data"], icon: "📊", cat: 4, title: "Reading Graphs",
    screens: () => [
      say("On a <b>bar graph</b>, check the <b>scale</b>. It may count by 2s or 5s!") +
        barGraph("Favorite Pet", ["Dog", "Cat", "Fish", "Bird"], [10, 6, 4, 8], 2) +
        say("The Dog bar reaches 10, so <b>10</b> students chose Dog."),
      say("On a <b>pictograph</b>, read the <b>key</b>. One picture can stand for more than 1.") +
        pictograph("Favorite Fruit", ["Apple", "Banana"], [15, 10], 5, "🍎") +
        ex("Key: 🍎 = 5 students → Apple has 3 pictures → 3 × 5 = <b>15</b>") +
        tip("On a dot plot, each dot is one student. Count the dots above the number."),
    ],
  },
  {
    id: "graphproblems", teks: ["3.8B"], topics: ["data"], icon: "🔎", cat: 4, title: "Solving Problems With Graphs",
    screens: () => [
      say("First read each number you need from the graph. Then do the math.") +
        ex("Dog 10, Cat 6.<br><b>How many more</b> chose Dog than Cat? 10 − 6 = <b>4</b>"),
      ex("<b>In all</b> / <b>together</b> → add: Dog or Cat → 10 + 6 = <b>16</b><br><b>How many more / fewer</b> → subtract") +
        tip("Write the numbers down first so you don't have to keep looking back."),
    ],
  },
];

const LESSON_BY_ID = Object.fromEntries(LESSONS.map((l) => [l.id, l]));
const LESSON_BY_TEKS = {};
for (const l of LESSONS) for (const t of l.teks) LESSON_BY_TEKS[t] = l;
const lessonForTeks = (teks) => LESSON_BY_TEKS[teks] || null;

// Practice questions for a lesson: drawn from its topics, keeping only questions on the lesson's skills.
function lessonQuestions(lesson, n = 5) {
  const qs = [], keys = new Set();
  for (let tries = 0; qs.length < n && tries < 2000; tries++) {
    const q = TOPICS[pick(lesson.topics)].gen();
    if (!lesson.teks.includes(q.teks) || keys.has(q.key)) continue;
    keys.add(q.key);
    qs.push(q);
  }
  return qs;
}
