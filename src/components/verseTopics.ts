import { verses } from "./verses";

export const TOPICS = ["Peace", "Hope", "Strength"] as const;
export type Topic = (typeof TOPICS)[number];

// Which verses from the verse list belong to each topic.
const TOPIC_REFS: Record<Topic, string[]> = {
  Peace: ["John 14:27", "Isaiah 26:3", "Philippians 4:7", "Psalm 46:10"],
  Hope: [
    "Jeremiah 29:11",
    "Romans 15:13",
    "Psalm 42:11",
    "Lamentations 3:22-23",
  ],
  Strength: [
    "Isaiah 40:31",
    "Psalm 46:1",
    "Philippians 4:13",
    "Isaiah 41:10",
    "Joshua 1:9",
  ],
};

export function versesForTopic(topic: Topic) {
  return TOPIC_REFS[topic]
    .map((ref) => verses.find((v) => v.ref === ref))
    .filter((v): v is (typeof verses)[number] => !!v);
}
