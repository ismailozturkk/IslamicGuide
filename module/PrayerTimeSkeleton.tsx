import Skeleton from "@/components/Skeleton";
import React from "react";
import { View } from "react-native";

const PrayerTimeSkeleton = () => {
  return (
    <Skeleton
      height={200}
      radius={40}
      shimmer={false}
      style={{
        marginHorizontal: 15,
        overflow: "hidden",
        justifyContent: "space-between",
      }}
    >
      <Skeleton width="100%" height={10} style={{ marginBottom: 10 }} />
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          paddingHorizontal: 20,
          marginBottom: 10,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            gap: 5,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Skeleton width={30} height={10} />
          <Skeleton width={30} height={10} />
          <Skeleton width={30} height={10} />
        </View>
        <View
          style={{
            flexDirection: "row",
            gap: 5,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Skeleton width={50} height={10} />
          <Skeleton width={50} height={10} />
        </View>
      </View>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          paddingHorizontal: 20,
          marginBottom: 20,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            gap: 5,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Skeleton width={30} height={30} style={{}} radius={15} />
          <Skeleton width={80} height={30} style={{}} radius={15} />
        </View>
        <View
          style={{
            flexDirection: "row",
            gap: 5,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Skeleton width={30} height={30} style={{}} radius={12} />
          <Skeleton width={30} height={30} style={{}} radius={12} />
          <Skeleton width={30} height={30} style={{}} radius={12} />
        </View>
      </View>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          paddingHorizontal: 20,
          marginBottom: 30,
        }}
      >
        <View
          style={{ gap: 5, justifyContent: "center", alignItems: "center" }}
        >
          <Skeleton width={35} height={35} style={{}} radius={50} />
          <Skeleton width={30} height={10} style={{}} radius={50} />
          <Skeleton width={30} height={10} style={{}} radius={50} />
        </View>
        <View
          style={{ gap: 5, justifyContent: "center", alignItems: "center" }}
        >
          <Skeleton width={35} height={35} style={{}} radius={50} />
          <Skeleton width={30} height={10} style={{}} radius={50} />
          <Skeleton width={30} height={10} style={{}} radius={50} />
        </View>
        <View
          style={{ gap: 5, justifyContent: "center", alignItems: "center" }}
        >
          <Skeleton width={35} height={35} style={{}} radius={50} />
          <Skeleton width={30} height={10} style={{}} radius={50} />
          <Skeleton width={30} height={10} style={{}} radius={50} />
        </View>
        <View
          style={{ gap: 5, justifyContent: "center", alignItems: "center" }}
        >
          <Skeleton width={35} height={35} style={{}} radius={50} />
          <Skeleton width={30} height={10} style={{}} radius={50} />
          <Skeleton width={30} height={10} style={{}} radius={50} />
        </View>
        <View
          style={{ gap: 5, justifyContent: "center", alignItems: "center" }}
        >
          <Skeleton width={35} height={35} style={{}} radius={50} />
          <Skeleton width={30} height={10} style={{}} radius={50} />
          <Skeleton width={30} height={10} style={{}} radius={50} />
        </View>
        <View
          style={{ gap: 5, justifyContent: "center", alignItems: "center" }}
        >
          <Skeleton width={35} height={35} style={{}} radius={50} />
          <Skeleton width={30} height={10} style={{}} radius={50} />
          <Skeleton width={30} height={10} style={{}} radius={50} />
        </View>

        <Skeleton
          width="100%"
          height={10}
          style={{ position: "absolute", top: 13, left: 20 }}
          radius={10}
        />
      </View>
    </Skeleton>
  );
};

export default PrayerTimeSkeleton;
