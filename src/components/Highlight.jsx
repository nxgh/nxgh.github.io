import { Fragment } from "react";
import { splitHighlight } from "../lib/story.js";

export default function Highlight({ text, query }) {
  const parts = splitHighlight(text, query);
  return parts.map((part, index) =>
    part.match ? <mark key={index}>{part.text}</mark> : <Fragment key={index}>{part.text}</Fragment>
  );
}
