import { StyleProp, Text, TextStyle } from "react-native";

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (n: string) => n.replace(/\d/g, (d) => SUP[Number(d)]);

// Verse texts may contain {2}-style markers where a new verse starts.
export const stripMarkers = (t: string) =>
  t
    .replace(/\{\d+\}/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();

// The first verse number comes from the reference ("Psalm 23:1-3" gives 1);
// the others come from the markers inside the text.
function parts(reference: string, marked: string) {
  const m = reference.match(/:(\d+)(?:[-–]\d+)?$/);
  const pieces = marked.split(/\{(\d+)\}/); // text, number, text, number, ...
  const out: { n?: string; text: string }[] = [{ n: m?.[1], text: pieces[0] }];
  for (let i = 1; i < pieces.length; i += 2) {
    out.push({ n: pieces[i], text: pieces[i + 1] ?? "" });
  }
  return out;
}

type Props = {
  reference: string;
  marked: string;
  style?: StyleProp<TextStyle>;
  numberStyle?: StyleProp<TextStyle>;
};

// Shows a verse like a printed Bible: small raised verse numbers in the text.
export default function VerseText({
  reference,
  marked,
  style,
  numberStyle,
}: Props) {
  return (
    <Text style={style}>
      {parts(reference, marked).map((p, i) => (
        <Text key={i}>
          {p.n ? <Text style={numberStyle}>{sup(p.n)}</Text> : null}
          {p.n ? "\u2009" : ""}
          {p.text}
        </Text>
      ))}
    </Text>
  );
}
