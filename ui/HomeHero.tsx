import type { ReactNode } from "react";


export function HomeHero(props: {children: ReactNode;}) {
  return <div className="markets-scene home-hero">
   <div className="home-hero-original">{props.children}</div>
 </div>;
}
