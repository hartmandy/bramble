import React from "react";
import { Image, Linking, StyleSheet, TouchableOpacity } from "react-native";

interface JuniperAdBannerProps {
  animalType?: string;
}

export default function JuniperAdBanner({ animalType }: JuniperAdBannerProps) {
  const handlePress = () => {
    const baseUrl = "https://www.juniper.wiki";

    if (animalType) {
      const searchParam = encodeURIComponent(animalType);
      Linking.openURL(`${baseUrl}/wildlife-directory?search=${searchParam}`);
    } else {
      Linking.openURL(baseUrl);
    }
  };

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <Image
        source={require("@/assets/images/juniper.png")}
        style={styles.image}
        resizeMode="contain"
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    marginVertical: 16,
    marginHorizontal: 16,
    overflow: "hidden",
    aspectRatio: 3.5,
    alignSelf: "center",
    width: "92%",
  },
  image: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
  },
});
