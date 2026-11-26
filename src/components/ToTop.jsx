import { ToTopIcon } from "./Icons.jsx";

export default function ToTop({ visible, t, onTop }) {
  return (
    <button
      className={"to-top" + (visible ? " is-visible" : "")}
      type="button"
      aria-label={t("toTop")}
      title={t("toTop")}
      onClick={onTop}
    >
      <ToTopIcon />
    </button>
  );
}
