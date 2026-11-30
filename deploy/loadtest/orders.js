import http from "k6/http";

export const options = {
  scenarios: {
    shoppers: {
      executor: "constant-arrival-rate",
      rate: Number(__ENV.RATE || 5),
      timeUnit: "1s",
      duration: __ENV.DURATION || "720h",
      preAllocatedVUs: 20,
    },
  },
};

const skus = ["sku-1001", "sku-1002", "sku-2040", "sku-3310", "sku-4721"];
const notes = ["", "", "", "Leave at the front door", "Gift wrap please", "Call on arrival"];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export default function () {
  const items = Array.from({ length: 1 + Math.floor(Math.random() * 3) }, () => pick(skus));
  const body = {
    items,
    amount: Math.round((10 + Math.random() * 290) * 100) / 100,
    customerNote: pick(notes),
  };
  http.post(`${__ENV.ORDERS_URL}/orders`, JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
  });
}
