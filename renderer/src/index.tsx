import { render } from "solid-js/web";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/700.css";
import "@/styles/globals.css";
import App from "./App";

const root = document.getElementById("root");
if (root) {
  render(() => <App />, root);
}
