import Skeleton from "@/components/Skeleton";
import React from "react";
import { Dimensions, View } from "react-native";

const { width: SCREEN_W } = Dimensions.get("window");
const rs = (n: number) => Math.round((SCREEN_W / 390) * n);

const PrayerTimeSkeleton = () => {
  return (
    <Skeleton
      height={rs(200)}
      radius={rs(40)}
      shimmer={false}
      style={{
        marginHorizontal: rs(15),
        overflow: "hidden",
        justifyContent: "space-between",
      }}
    >
      <Skeleton width="100%" height={rs(10)} style={{ marginBottom: rs(10) }} />
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          paddingHorizontal: rs(20),
          marginBottom: rs(10),
        }}
      >
        <View style={{ flexDirection: "row", gap: 5, justifyContent: "center", alignItems: "center" }}>
          <Skeleton width={rs(30)} height={rs(10)} />
          <Skeleton width={rs(30)} height={rs(10)} />
          <Skeleton width={rs(30)} height={rs(10)} />
        </View>
        <View style={{ flexDirection: "row", gap: 5, justifyContent: "center", alignItems: "center" }}>
          <Skeleton width={rs(50)} height={rs(10)} />
          <Skeleton width={rs(50)} height={rs(10)} />
        </View>
      </View>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          paddingHorizontal: rs(20),
          marginBottom: rs(20),
        }}
      >
        <View style={{ flexDirection: "row", gap: 5, justifyContent: "center", alignItems: "center" }}>
          <Skeleton width={rs(30)} height={rs(30)} radius={rs(15)} />
          <Skeleton width={rs(80)} height={rs(30)} radius={rs(15)} />
        </View>
        <View style={{ flexDirection: "row", gap: 5, justifyContent: "center", alignItems: "center" }}>
          <Skeleton width={rs(30)} height={rs(30)} radius={rs(12)} />
          <Skeleton width={rs(30)} height={rs(30)} radius={rs(12)} />
          <Skeleton width={rs(30)} height={rs(30)} radius={rs(12)} />
        </View>
      </View>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          paddingHorizontal: rs(20),
          marginBottom: rs(30),
        }}
      >
        {[...Array(6)].map((_, i) => (
          <View key={i} style={{ gap: 5, justifyContent: "center", alignItems: "center" }}>
            <Skeleton width={rs(35)} height={rs(35)} radius={50} />
            <Skeleton width={rs(30)} height={rs(10)} radius={50} />
            <Skeleton width={rs(30)} height={rs(10)} radius={50} />
          </View>
        ))}
        <Skeleton
          width="100%"
          height={rs(10)}
          style={{ position: "absolute", top: rs(13), left: rs(20) }}
          radius={10}
        />
      </View>
    </Skeleton>
  );
};

export default PrayerTimeSkeleton;
