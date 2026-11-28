import { createElement, type ComponentProps } from "react";

export default function FixtureLink(props: ComponentProps<"a">) {
  return createElement("a", {
    ...props,
    onClick(event) {
      props.onClick?.(event);
      if (!event.defaultPrevented) {
        event.preventDefault();
        document.body.dataset.route = props.href;
      }
    },
  });
}
