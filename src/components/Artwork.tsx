import Image from "next/image";
import type { Broadcast } from "@/lib/catalog";
export default function Artwork({
  item,
  priority = false,
}: {
  item: Broadcast;
  priority?: boolean;
}) {
  return (
    <div className="art" data-tone={item.tone}>
      <Image
        unoptimized
        loading={priority ? "eager" : "lazy"}
        width={1280}
        height={900}
        src={item.imageUrl}
        alt=""
      />
    </div>
  );
}
