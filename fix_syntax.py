import re

files = [
    r"c:\Users\ismail\Desktop\projeler\IslamicGuide\app\screens\Main\ZekatFitreScreen\ZekatFitreScreen.tsx",
    r"c:\Users\ismail\Desktop\projeler\IslamicGuide\app\screens\Main\IslamicInformation\IslamicInformation.tsx",
]

for filepath in files:
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # Convert broken props -> prop={theme.xxx}
    content = re.sub(r'([a-zA-Z0-9_]+)=theme\.([a-zA-Z0-9_\.]+)', r'\1={theme.\2}', content)
    
    # Convert broken rgba/template props -> prop={`${theme.xxx}1A`}
    content = re.sub(r'([a-zA-Z0-9_]+)=`\$\{theme\.([a-zA-Z0-9_\.]+)\}([a-zA-Z0-9_]+)`', r'\1={`${theme.\2}\3`}', content)

    # UseTheme import
    if "useTheme" not in content:
        content = content.replace('import React', 'import { useTheme } from "@/hooks/useTheme";\nimport React')

    # Convert styles object to dynamic generator
    content = content.replace("const styles = StyleSheet.create({", "const getStyles = (theme: any) => StyleSheet.create({")

    # Inject useTheme and styles to functional components
    # Specifically for ZekatFitreScreen
    content = content.replace("const InputRow = ({ label, placeholder, value, onChangeText, icon, unit }) => (", 
                              "const InputRow = ({ label, placeholder, value, onChangeText, icon, unit }) => {\n  const theme = useTheme();\n  const styles = getStyles(theme);\n  return (")
    # Need to match the closing parenthesis of InputRow
    if "ZekatFitreScreen" in filepath:
        content = content.replace("  </View>\n);", "  </View>\n  );\n};")
        content = content.replace("const AssetInputRow = ({ asset, updateAsset, removeAsset }) => {",
                                  "const AssetInputRow = ({ asset, updateAsset, removeAsset }) => {\n  const theme = useTheme();\n  const styles = getStyles(theme);")
        content = content.replace("const ZakatFitreScreen = () => {", 
                                  "const ZakatFitreScreen = () => {\n  const theme = useTheme();\n  const styles = getStyles(theme);")
    else:
        # For IslamicInformation
        components_to_inject = [
            "const NamazContent = () => {",
            "const SurelerContent = () => {",
            "const AbdestContent = () => {",
            "const OrucContent = () => {",
            "const ZekatContent = () => {",
            "const IslamicInformation = () => {"
        ]
        for comp in components_to_inject:
            content = content.replace(comp, comp + "\n  const theme = useTheme();\n  const styles = getStyles(theme);")

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
print("Syntax formatting complete.")
