import assert from "node:assert/strict";
import test from "node:test";
import {
  SVG_STYLE_PROPERTIES,
  inlineSvgComputedStyles
} from "../assets/renderer/src/inline-svg-styles.js";

function fakeElement(initialStyle = null) {
  const properties = new Map();
  return {
    initialStyle,
    getAttribute(name) {
      return name === "style" ? this.initialStyle : null;
    },
    setAttribute(name, value) {
      if (name === "style") this.initialStyle = value;
    },
    removeAttribute(name) {
      if (name === "style") this.initialStyle = null;
    },
    style: {
      setProperty(name, value, priority = "") {
        properties.set(name, { value, priority });
      }
    },
    properties
  };
}

test("inlines computed presentation styles on every SVG descendant and restores them", () => {
  const svg = fakeElement("overflow: visible");
  const route = fakeElement();
  const label = fakeElement("font-weight: 900");
  const root = {
    querySelectorAll(selector) {
      assert.equal(selector, "svg, svg *");
      return [svg, route, label];
    }
  };
  const values = new Map([
    [svg, { overflow: "visible" }],
    [route, { fill: "none", stroke: "rgb(169, 93, 53)" }],
    [
      label,
      {
        fill: "rgb(238, 228, 213)",
        "font-family": '"Noto Serif TC Variable", serif',
        "font-size": "18px"
      }
    ]
  ]);

  const restore = inlineSvgComputedStyles(root, (element) => ({
    getPropertyPriority: () => "",
    getPropertyValue: (property) => values.get(element)?.[property] ?? ""
  }));

  assert.ok(SVG_STYLE_PROPERTIES.includes("fill"));
  assert.ok(SVG_STYLE_PROPERTIES.includes("stroke"));
  assert.deepEqual(route.properties.get("stroke"), {
    value: "rgb(169, 93, 53)",
    priority: ""
  });
  assert.deepEqual(label.properties.get("fill"), {
    value: "rgb(238, 228, 213)",
    priority: ""
  });
  assert.deepEqual(label.properties.get("font-family"), {
    value: '"Noto Serif TC Variable", serif',
    priority: ""
  });

  restore();

  assert.equal(svg.initialStyle, "overflow: visible");
  assert.equal(route.initialStyle, null);
  assert.equal(label.initialStyle, "font-weight: 900");
});
