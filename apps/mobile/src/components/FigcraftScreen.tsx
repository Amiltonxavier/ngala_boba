import React from "react";
import { Image, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { router, type Href } from "expo-router";
import { designIcons, placeholderImage, type DesignIconName } from "../design/icons";
import { colors, fonts, grid } from "../design/tokens";
import type { DesignNode, DesignSpec } from "../design/types";

function color(value?: string) {
  if (!value) return undefined;
  return value.startsWith("$") ? colors[value.slice(1) as keyof typeof colors] ?? value : value;
}

function cornerStyle(radius: number | number[] | undefined) {
  if (radius === undefined) return null;
  if (typeof radius === "number") return { borderRadius: radius };
  const [tl, tr, br, bl] = radius;
  return {
    borderTopLeftRadius: tl,
    borderTopRightRadius: tr,
    borderBottomRightRadius: br,
    borderBottomLeftRadius: bl,
  };
}

function DesignLayer({ node }: { node: DesignNode }) {
  const box = {
    position: "absolute" as const,
    left: node.x,
    top: node.y,
    width: node.w,
    height: node.h,
    ...cornerStyle(node.r),
  };

  let content: React.ReactNode = null;
  if (node.t === "text") {
    const size = node.fs ?? 15;
    content = (
      <Text
        style={{
          width: "100%",
          height: "100%",
          color: color(node.c) ?? colors.ink,
          fontSize: size,
          fontFamily: fonts[node.fw as keyof typeof fonts] ?? fonts.Regular,
          lineHeight: Math.round(size * (node.lh ?? 1.4)),
          textAlign: (node.a as "left" | "center" | "right") ?? "left",
          includeFontPadding: false,
        }}
      >
        {node.s ?? ""}
      </Text>
    );
  } else if (node.t === "icon") {
    content = (
      <Image
        source={designIcons[(node.n ?? "back") as DesignIconName] ?? designIcons.back}
        style={{ width: "100%", height: "100%" }}
        resizeMode="contain"
      />
    );
  } else if (node.t === "image") {
    content = <Image source={placeholderImage} style={{ width: "100%", height: "100%" }} resizeMode="stretch" />;
  } else {
    content = node.c || node.bc ? (
      <View
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: color(node.c),
          borderColor: color(node.bc),
          borderWidth: node.bw,
          ...cornerStyle(node.r),
        }}
      />
    ) : null;
  }

  return node.to ? (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(node.to as Href)}
      style={({ pressed }) => [box, pressed ? { opacity: 0.8 } : null]}
    >
      {content}
    </Pressable>
  ) : (
    <View style={box}>{content}</View>
  );
}

/** Renders a screen transcribed from the FigCraft design reference, scaled to the device width. */
export function FigcraftScreen({ spec }: { spec: DesignSpec }) {
  const { width } = useWindowDimensions();
  const scale = Math.min(width / grid.width, 1.25);

  return (
    <ScrollView
      className="flex-1 bg-canvas"
      contentContainerStyle={{
        alignItems: "center",
        paddingBottom: 24,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ width: spec.w * scale, height: spec.h * scale }}>
        <View
          style={{
            width: spec.w,
            height: spec.h,
            backgroundColor: color(spec.bg ?? undefined) ?? colors.canvas,
            ...cornerStyle(spec.radius ?? 28),
            overflow: "hidden",
            transform: [{ scale }],
            transformOrigin: "top left",
          }}
        >
          {spec.nodes.map((node) => (
            <DesignLayer key={node.i} node={node} />
          ))}
        </View>
      </View>
    </ScrollView>
  );
}
