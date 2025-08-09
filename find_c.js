const fs = require('fs');

function decodeValue(encodedStr, base) {
  const BASE = BigInt(base);
  let result = BigInt(0);
  for (let char of encodedStr.toLowerCase()) {
    let digit;
    if (char >= '0' && char <= '9') {
      digit = BigInt(char.charCodeAt(0) - '0'.charCodeAt(0));
    } else if (char >= 'a' && char <= 'z') {
      digit = BigInt(char.charCodeAt(0) - 'a'.charCodeAt(0) + 10);
    } else {
      throw new Error(`Invalid character '${char}' in encoded value`);
    }
    if (digit >= BASE) {
      throw new Error(`Digit '${char}' out of range for base ${base}`);
    }
    result = result * BASE + digit;
  }
  return result;
}

function bigIntToNumber(bigIntVal) {
  const maxSafe = BigInt(Number.MAX_SAFE_INTEGER);
  if (bigIntVal > maxSafe || bigIntVal < -maxSafe) {
    console.warn("Warning: value exceeds Number.MAX_SAFE_INTEGER, precision may be lost");
  }
  return Number(bigIntVal);
}

function solveQuadratic(points) {
  let x1 = points[0].x, y1 = points[0].y;
  let x2 = points[1].x, y2 = points[1].y;
  let x3 = points[2].x, y3 = points[2].y;

  const det = (a,b,c,d,e,f,g,h,i) =>
    a*(e*i - f*h) - b*(d*i - f*g) + c*(d*h - e*g);

  let D = det(x1*x1, x1, 1,
              x2*x2, x2, 1,
              x3*x3, x3, 1);

  if (D === 0) throw new Error("Points do not define a unique quadratic polynomial");

  let Da = det(y1, x1, 1,
               y2, x2, 1,
               y3, x3, 1);

  let Db = det(x1*x1, y1, 1,
               x2*x2, y2, 1,
               x3*x3, y3, 1);

  let Dc = det(x1*x1, x1, y1,
               x2*x2, x2, y2,
               x3*x3, x3, y3);

  let a = Da / D;
  let b = Db / D;
  let c = Dc / D;

  return {a,b,c};
}

function main() {
  if (process.argv.length < 3) {
    console.error("Usage: node find_c.js <input.json>");
    process.exit(1);
  }

  let inputFile = process.argv[2];
  let data;

  try {
    data = JSON.parse(fs.readFileSync(inputFile, 'utf-8'));
  } catch (e) {
    console.error("Failed to read or parse JSON input:", e.message);
    process.exit(1);
  }

  const n = data.keys.n;
  const k = data.keys.k;

  // Parse points with decoding
  let points = [];
  for (let key in data) {
    if (key === "keys") continue;
    let x = parseInt(key);
    let base = data[key].base;
    let val = data[key].value;

    try {
      let yBigInt = decodeValue(val, base);
      let y = bigIntToNumber(yBigInt);
      points.push({x, y});
    } catch (err) {
      console.error(`Error decoding value for x=${x}:`, err.message);
      process.exit(1);
    }
  }

  // Sort points by x ascending
  points.sort((p1, p2) => p1.x - p2.x);

  // Pick first k points to solve polynomial
  if (points.length < k) {
    console.error(`Not enough points to solve polynomial of degree ${k-1}`);
    process.exit(1);
  }

  let chosenPoints = points.slice(0, k);

  // Solve quadratic coefficients
  try {
    let {a,b,c} = solveQuadratic(chosenPoints);
    console.log(c);
  } catch (e) {
    console.error("Failed to solve polynomial:", e.message);
    process.exit(1);
  }
}

main();
