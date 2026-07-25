export const SVG_STYLE_PROPERTIES = [
  "color",
  "fill",
  "fill-opacity",
  "font-family",
  "font-size",
  "font-style",
  "font-weight",
  "letter-spacing",
  "opacity",
  "paint-order",
  "stroke",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "stroke-opacity",
  "stroke-width",
  "text-anchor",
  "vector-effect"
];

/**
 * Inline computed SVG presentation styles so DOM-to-image serializers do not
 * lose stylesheet rules when they deep-clone an SVG subtree.
 *
 * @param {ParentNode} root
 * @param {(element: Element) => CSSStyleDeclaration} [readStyle]
 * @returns {() => void}
 */
export function inlineSvgComputedStyles(
  root,
  readStyle = (element) => window.getComputedStyle(element)
) {
  /** @type {Array<{element: Element, originalStyle: string | null}>} */
  const originals = [];

  for (const element of root.querySelectorAll("svg, svg *")) {
    const originalStyle = element.getAttribute("style");
    const computed = readStyle(element);
    const inlineStyle = /** @type {SVGElement} */ (element).style;
    originals.push({ element, originalStyle });

    for (const property of SVG_STYLE_PROPERTIES) {
      const value = computed.getPropertyValue(property);
      if (!value) continue;
      inlineStyle.setProperty(
        property,
        value,
        computed.getPropertyPriority(property)
      );
    }
  }

  return () => {
    for (const { element, originalStyle } of originals) {
      if (originalStyle === null) {
        element.removeAttribute("style");
      } else {
        element.setAttribute("style", originalStyle);
      }
    }
  };
}
