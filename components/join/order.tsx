"use client";

import { useRef, useState } from "react";
import { MozSelect } from "@/components/acorn/acorn";
import { taka } from "@/lib/money";
import { form } from "./content";

const { order, sizeChart } = form;
const SIZES = form.shirt.sizes;
const MAX = 50;

export type Gender = "" | "boy" | "girl";
// One size and one quantity per item. Items with no size leave size empty.
export type Line = { size: string; qty: number; style?: string };
export type Cart = Record<string, Line | undefined>;

export type Product = (typeof order.products)[number];

export const productsFor = (gender: Gender) =>
  order.products.filter((p) => gender && p.for.includes(gender));

// Every item starts at one piece. Set it to 0 to skip.
export const pieces = (cart: Cart, id: string) => cart[id]?.qty ?? 1;

/** True when a sized item is ordered with no size picked. */
export const missingSize = (gender: Gender, cart: Cart) =>
  productsFor(gender).some(
    (p) => p.sizes && pieces(cart, p.id) && !cart[p.id]?.size,
  );

/** The compulsory fee, less the food share when food is skipped. */
export const feeFor = (food: boolean) =>
  order.fee - (food ? 0 : order.food.share);

export function totals(gender: Gender, cart: Cart, food = true) {
  const lines = productsFor(gender)
    .map((p) => ({ product: p, qty: pieces(cart, p.id) }))
    .filter((line) => line.qty > 0);
  const extras = lines.reduce((sum, l) => sum + l.qty * l.product.price, 0);
  const shirt = gender === "girl" ? order.compulsory.shirt.price : 0;
  return { lines, extras, shirt, total: feeFor(food) + shirt + extras };
}

/** The taka sign (Bengali letter, Wikimedia Commons) followed by the amount. */
function Price({ amount }: { amount: number }) {
  return (
    <span className="rd-price">
      <svg
        viewBox="345.19 399.56 220 270"
        width="12"
        height="15"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="m 392.33418,406.42427 c 10.74527,2.9e-4 19.16243,4.4775 25.2515,13.43164 6.44712,8.59653 10.02889,20.41637 10.74531,35.45955 l 0,56.41291 15.04344,0 25.2515,25.78876 -40.29494,0 0,73.06815 c -7e-5,5.73092 2.14899,10.92448 6.44719,15.5807 4.29805,4.65638 11.2825,6.98453 20.95337,6.98446 12.53609,7e-5 25.78863,-6.98438 39.75767,-20.95337 14.32693,-14.32698 21.84865,-29.01223 22.56516,-44.05579 l -6.44719,0.53726 c -22.92347,1.4e-4 -34.38513,-12.17788 -34.38501,-36.53407 -1.2e-4,-8.2379 2.68621,-15.58053 8.05899,-22.0279 5.37252,-6.44699 14.32694,-9.67058 26.86329,-9.67078 13.25239,2e-4 24.35587,5.73103 33.31048,17.1925 9.31241,11.46184 13.96871,25.43074 13.96891,41.90673 -1.9e-4,24.35617 -10.38733,47.63767 -31.16142,69.84456 -20.41625,22.20704 -44.77227,33.31052 -73.06815,33.31048 -10.38722,4e-5 -21.49071,-4.47717 -33.31048,-13.43165 -11.46172,-9.31254 -18.26708,-18.26696 -20.41609,-26.86329 l 0,-84.88799 -25.78877,0 -24.71422,-25.78876 50.50298,0 0,-51.04025 c -4e-5,-10.38689 -6.26814,-16.4759 -18.8043,-18.26704 -5.73086,2.6e-4 -9.49171,0.8957 -11.28258,2.68633 -3.22361,-5.3724 -6.26811,-11.81958 -9.13352,-19.34157 l 0,-2.68633 c -10e-6,-4.65602 3.58176,-8.59597 10.74531,-11.81985 7.16353,-3.2233 13.61071,-4.8351 19.34157,-4.83539" />
      </svg>
      <span className="moz-sr-only">Taka </span>
      {amount.toLocaleString("en-IN")}
    </span>
  );
}

function Stepper({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="rd-stepper" role="group" aria-label={label}>
      <button
        type="button"
        aria-label={`One less ${label}`}
        disabled={value <= 0}
        onClick={() => onChange(value - 1)}
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path
            d="M3 8h10"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </button>
      <output aria-live="polite">{value}</output>
      <button
        type="button"
        aria-label={`One more ${label}`}
        disabled={value >= MAX}
        onClick={() => onChange(value + 1)}
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path
            d="M3 8h10M8 3v10"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </button>
    </div>
  );
}

/** A button that opens the size chart on top of the page. */
export function SizeChart() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        className="rd-link-button"
        onClick={() => dialog.current?.showModal()}
      >
        {order.extras.sizeChart}
      </button>
      <dialog
        ref={dialog}
        className="rd-chart"
        aria-label={sizeChart.title}
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close();
        }}
      >
        <div className="rd-chart__panel">
          <h3>{sizeChart.title}</h3>
          <p>{sizeChart.note}</p>
          <table>
            <thead>
              <tr>
                {sizeChart.columns.map((c) => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sizeChart.rows.map(([size, ...rest]) => (
                <tr key={size}>
                  <th scope="row">{size}</th>
                  {rest.map((cell, i) => (
                    <td key={i}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <button
            type="button"
            className="rd-btn-primary"
            onClick={() => dialog.current?.close()}
            autoFocus
          >
            {sizeChart.close}
          </button>
        </div>
      </dialog>
    </>
  );
}

/** A link that opens a product picture on top of the page. */
function DesignViewer({ name, src }: { name: string; src: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="rd-link-button"
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        {order.extras.viewDesign}
      </button>
      <dialog
        ref={dialog}
        className="rd-chart rd-design"
        aria-label={`${name} design`}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close();
        }}
      >
        <div className="rd-chart__panel">
          <h3>{name}</h3>
          {/* Loaded only when opened. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {open && <img src={src} alt={`${name} design`} />}
          <button
            type="button"
            className="rd-btn-primary"
            onClick={() => dialog.current?.close()}
            autoFocus
          >
            {sizeChart.close}
          </button>
        </div>
      </dialog>
    </>
  );
}

/** Where the compulsory fee goes, item by item. */
export function Compulsory({ food }: { food: boolean }) {
  const { compulsory: c, students } = order;
  const fee = feeFor(food);
  const share = (cost: number) => Math.round(cost / students);

  return (
    <>
      <p className="rd-join-form__note">{c.intro}</p>
      <table className="rd-table">
        <thead>
          <tr>
            <th scope="col">{c.columns[0]}</th>
            <th scope="col" className="rd-num">
              {c.columns[1]}
            </th>
            <th scope="col" className="rd-num">
              {c.columns[2]}
            </th>
          </tr>
        </thead>
        <tbody>
          {c.items.map((i) => (
            <tr key={i.name}>
              <th scope="row">{i.name}</th>
              <td className="rd-num">{taka(i.cost)}</td>
              <td className="rd-num">
                {i.name === c.foodName && !food
                  ? "Skipped"
                  : taka(share(i.cost))}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{c.rounding}</th>
            <td />
            <td className="rd-num">{taka(fee)}</td>
          </tr>
        </tfoot>
      </table>
    </>
  );
}

/** The girls’ white shirt: compulsory, so it has its own section. */
export function WhiteShirt({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (size: string) => void;
  error?: string;
}) {
  return (
    <>
      <p className="rd-join-form__note">{order.compulsory.shirt.note}</p>
      <MozSelect
        name="whiteSize"
        label={order.sizeLabel}
        value={value}
        error={error}
        onChange={(e) => onChange(e.target.value)}
        options={[
          { value: "", label: "Choose a size" },
          ...SIZES.map((size) => ({ value: size, label: size })),
        ]}
      />
      <SizeChart />
    </>
  );
}

/** Optional merchandise: pick a quantity, and a size if the item has one. */
export function Extras({
  gender,
  cart,
  onChange,
  error,
  food,
  onFood,
}: {
  gender: Gender;
  cart: Cart;
  food: boolean;
  onFood: (yes: boolean) => void;
  onChange: (id: string, line: Line) => void;
  error?: string;
}) {
  const products = productsFor(gender);
  if (!products.length) return null;

  return (
    <>
      <p className="rd-join-form__note">{order.extras.intro}</p>
      <table className="rd-table rd-extras">
        <tbody>
          <tr>
            <th scope="row">{order.food.title}</th>
            <td className="rd-num">
              <div className="rd-line">
                <div
                  className="rd-yesno"
                  role="group"
                  aria-label={order.food.note}
                >
                  {order.food.options.map((o) => (
                    <button
                      key={o.value}
                      type="button"
                      aria-pressed={food === (o.value === "yes")}
                      onClick={() => onFood(o.value === "yes")}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
                <Price amount={food ? order.food.share : 0} />
              </div>
            </td>
          </tr>
          {products.map((p) => {
            const line = cart[p.id] ?? { size: "", qty: 1 };
            const styles = (p as { styles?: string[] }).styles;
            return (
              <tr key={p.id}>
                <th scope="row">
                  {p.name}
                  <DesignViewer name={p.name} src={p.design} />
                </th>
                <td className="rd-num">
                  <div className="rd-line">
                    {(p.sizes || styles) && (
                      <div className="rd-opts">
                        {styles && (
                          <select
                            aria-label={`${p.name} style`}
                            value={line.style ?? styles[0]}
                            onChange={(e) =>
                              onChange(p.id, { ...line, style: e.target.value })
                            }
                          >
                            {styles.map((style) => (
                              <option key={style}>{style}</option>
                            ))}
                          </select>
                        )}
                        {p.sizes && (
                          <select
                            aria-label={`${p.name} size`}
                            value={line.size}
                            onChange={(e) =>
                              onChange(p.id, { ...line, size: e.target.value })
                            }
                          >
                            <option value="">{order.sizeLabel}</option>
                            {SIZES.map((size) => (
                              <option key={size}>{size}</option>
                            ))}
                          </select>
                        )}
                      </div>
                    )}
                    <Stepper
                      label={p.name}
                      value={line.qty}
                      onChange={(qty) => onChange(p.id, { ...line, qty })}
                    />
                    <Price amount={p.price * line.qty} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {error && (
        <p className="rd-join-error" role="alert">
          {error}
        </p>
      )}
      <p className="rd-total">
        <span>{order.summary.total}</span>
        <Price amount={totals(gender, cart, food).total} />
      </p>
      <SizeChart />
    </>
  );
}
