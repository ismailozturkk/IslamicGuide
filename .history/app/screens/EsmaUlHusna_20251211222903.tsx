import React from "react";
import { StyleSheet, Text, View } from "react-native";

const EsmaUlHusna = () => {
  const apiKey = "SQcUXZyiaFkjisbYNpLpvZBzf0UUg38tvrqSgWMJaG0plWn1";
  fetch(
    `https://islamicapi.com/api/v1/asma-ul-husna/?language=tr&api_key=${apiKey}`
  )
    .then((res) => res.json())
    .then((json) => {
      console.log(json.data.names); // 99 isim
    })
    .catch((err) => console.error(err));

  return (
    <View>
      <Text style={styles.text}>EsmaUlHusna</Text>
    </View>
  );
};

export default EsmaUlHusna;

const styles = StyleSheet.create({ text: { color: "white" } });
