// Rag Day 27 printable registration form (black and white).
// Each A4 landscape sheet holds two identical A5 forms; cut along the dashed line.
// Design follows the Tidemark whitepaper: same fonts, type scale, rules and tables.
// Compile from this folder (FONTS = the whitepaper's fonts/ubuntu-sans folder):
//   typst compile --font-path FONTS --input gender=male   registration.typ registration-male.pdf
//   typst compile --font-path FONTS --input gender=female registration.typ registration-female.pdf
// Prices are copied from the live database on 20 December 2026. Update them here.

#let female = sys.inputs.at("gender", default: "male") == "female"
#let who = if female [Female] else [Male]

#let fee = 420
#let white-shirt = 220

// name, price, sized
#let extras = (
  ([Drop Shoulder T-shirt], 430, true),
  ([Polo T-shirt], 380, true),
  ([Bag], 700, false),
  ([Key ring], 30, false),
  ([Cap], 100, false),
)
#if not female { extras.push(([White T-shirt for boys], 100, true)) }

#set document(title: "Rag Day 27 Registration Form (" + if female { "Female" } else { "Male" } + ")")

// ---- Palette: the whitepaper's, in black and grays ----
#let black-ink = rgb("#000000")
#let charcoal  = rgb("#1a1a1a")
#let gray-6    = rgb("#555555")
#let gray-3    = rgb("#bdbdbd")

#set page(paper: "a4", flipped: true, margin: 0pt)
#set text(font: "Ubuntu Sans", size: 8.5pt, fill: charcoal, hyphenate: false)
#set par(leading: 0.72em, spacing: 0.8em)

#show grid: set block(above: 0pt, below: 0pt)

// H1 of the whitepaper: bold, with a full-width rule under it
#show heading.where(level: 1): it => block(above: 1em, below: 0.4em, width: 100%)[
  #text(size: 10.5pt, weight: "bold", fill: black-ink)[#it.body]
  #v(-0.55em)
  #line(length: 100%, stroke: 1pt + black-ink)
]

#set table(stroke: (x, y) => (
  top: if y == 0 { 1pt + charcoal } else if y == 1 { 0.5pt + gray-3 } else { 0.3pt + gray-3 },
  bottom: 0.3pt + gray-3,
  left: none,
  right: none,
))
#let thead-fill(x, y) = if y == 0 { rgb("#ebebeb") } else { none }
#let th(body) = text(weight: "bold", body)

// ---- Text fields: a label and a line to write on ----
#let rule = box(width: 1fr, line(length: 100%, stroke: 0.5pt + charcoal))
#let field(label) = block(above: 0pt, below: 0pt, height: 0.66cm, width: 100%,
  align(bottom)[#label #h(0.4em) #rule])
#let pair(a, b) = grid(columns: (1fr, 1fr), column-gutter: 1em, field(a), field(b))
#let blank = align(bottom, box(width: 100%, height: 1.1em,
  align(bottom, line(length: 100%, stroke: 0.5pt + gray-6))))

#let form = [
#set block(spacing: 0.9em)
// ---- Title ----
#align(center)[
  #text(size: 14pt, weight: "bold", fill: black-ink)[Rag Day 27 Registration Form]
  #v(-0.3em)
  #text(size: 9.5pt, weight: "light")[SSC 27 of BCPSC #h(0.3em) | #h(0.3em) #who students]
]
#v(0.1em)
#line(length: 100%, stroke: 0.5pt + charcoal)

= Student details
#field[Full name]
#pair[ID number (6 digits)][Section]
#pair[Class roll][Mobile number]
#field[Email]

= Order
#let rows = ()
#rows.push(([Batch fee (food and drinks included)], [#fee], [], [], [#fee]))
#if female {
  rows.push(([White shirt (compulsory)], [#white-shirt], blank, [], [#white-shirt]))
}
#for (name, price, sized) in extras {
  rows.push((name, [#price], if sized { blank } else { [] }, blank, blank))
}

#block[
  #set text(size: 8pt)
  #table(
    columns: (1fr, 1.3cm, 1.1cm, 1.4cm, 1.8cm),
    fill: thead-fill,
    inset: (x: 3pt, y: 4pt),
    align: (x, y) => if x == 0 { left + bottom } else { center + bottom },
    th[Item], th[Price (Tk)], th[Size], th[Quantity], th[Amount (Tk)],
    ..rows.flatten(),
    table.cell(colspan: 4, th[Total (Tk)]), blank,
  )
]

#block(breakable: false)[
  #set text(size: 6.8pt)
  #table(
    columns: (1.1fr,) + (1fr,) * 6,
    fill: thead-fill,
    inset: (x: 1pt, y: 2pt),
    align: center,
    th[Size (in)], th[Chest], th[Waist], th[Length], th[Shoulder], th[Sleeve length], th[Sleeve opening],
    [S], [38], [37], [25], [15], [6.5], [4.2],
    [M], [40], [39], [27], [17], [8.5], [6.2],
    [L], [42], [41], [28], [17.5], [9], [6.5],
    [XL], [44], [43], [29], [18], [9.5], [6.7],
    [XXL], [46], [45], [31], [20], [11.5], [8.7],
  )
]

#field[Cash paid to (name)]

#block(above: 1.4em, below: 0pt)[I'm okay with the Rag Day 27 team handling my info.]
#pair[Student's signature][Date]

= For office use
#pair[Received by][Signature and date]
]

// ---- Two forms per sheet ----
#grid(
  columns: (1fr, 1fr),
  rows: 100%,
  inset: (x: 0.9cm, y: 0.8cm),
  stroke: (x, y) => if x == 1 { (left: (paint: gray-6, thickness: 0.5pt, dash: "dashed")) },
  form, form,
)
