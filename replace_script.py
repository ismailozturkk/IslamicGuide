import os
import re

app_dir = r"c:\Users\ismail\Desktop\projeler\IslamicGuide\app"
for root, dirs, files in os.walk(app_dir):
    for file in files:
        if file.endswith('.tsx') or file.endswith('.ts'):
            filepath = os.path.join(root, file)
            with open(filepath, 'r', encoding='utf-8') as f:
                content = f.read()

            new_content = re.sub(r'theme\.brand(?!\.)', r'theme.accent', content)
            
            if file == "Favorites.tsx":
                if "import quranInfo from" not in new_content:
                    new_content = new_content.replace('import { router } from "expo-router";', 'import quranInfo from "@/json/QuranInfo.json";\nimport { router } from "expo-router";')
                if "const markdownStyles" not in new_content:
                    target = 'export default Favorites;\n\nconst styles = StyleSheet.create({'
                    replacement = 'export default Favorites;\n\nconst markdownStyles = StyleSheet.create({\n  body: { color: "#F8FAFC", fontSize: 15, lineHeight: 24 },\n  heading1: { color: "#7495e2", marginTop: 10, marginBottom: 5 },\n  heading2: { color: "#7495e2", marginTop: 10, marginBottom: 5 },\n  strong: { color: "#FFD600", fontWeight: "bold" },\n  code_inline: { backgroundColor: "#0F172A", color: "#38bdf8", padding: 4, borderRadius: 5, },\n  paragraph: { marginBottom: 10 },\n});\n\nconst styles = StyleSheet.create({'
                    new_content = new_content.replace(target, replacement)

            if new_content != content:
                with open(filepath, 'w', encoding='utf-8') as f:
                    f.write(new_content)
                print("Updated " + filepath)
