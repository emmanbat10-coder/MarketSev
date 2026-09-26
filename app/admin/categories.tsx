import React, {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import {
  ArrowLeft,
  Check,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react-native";

import {
  router,
  useFocusEffect,
} from "expo-router";

import { supabase } from "../../services/supabase";

type Category = {
  id: number;
  name: string;
};

export default function CategoriesAdmin() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [filteredCategories, setFilteredCategories] =
    useState<Category[]>([]);

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);

  const [editingCategory, setEditingCategory] =
    useState<Category | null>(null);

  const [categoryName, setCategoryName] = useState("");

  /*
  ==========================================================
  CHARGER LES CATÉGORIES
  ==========================================================
  */

  async function loadCategories(showLoader = true) {
    try {
      if (showLoader) {
        setLoading(true);
      }

      const { data, error } = await supabase
        .from("categories")
        .select("id,name")
        .order("name", {
          ascending: true,
        });

      if (error) {
        console.log(
          "Erreur chargement catégories :",
          error.message
        );

        Alert.alert(
          "Erreur",
          "Impossible de charger les catégories."
        );

        return;
      }

      setCategories((data || []) as Category[]);
    } catch (error) {
      console.log(
        "Erreur catégories :",
        error
      );

      Alert.alert(
        "Erreur",
        "Une erreur est survenue lors du chargement."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  /*
  ==========================================================
  CHARGEMENT INITIAL
  ==========================================================
  */

  useEffect(() => {
    loadCategories();
  }, []);

  /*
  ==========================================================
  RECHARGER À CHAQUE RETOUR SUR LA PAGE
  ==========================================================
  */

  useFocusEffect(
    useCallback(() => {
      loadCategories(false);
    }, [])
  );

  /*
  ==========================================================
  RECHERCHE
  ==========================================================
  */

  useEffect(() => {
    const searchText = search
      .trim()
      .toLowerCase();

    if (!searchText) {
      setFilteredCategories(categories);
      return;
    }

    const filtered = categories.filter(
      (category) =>
        category.name
          .toLowerCase()
          .includes(searchText)
    );

    setFilteredCategories(filtered);
  }, [search, categories]);

  /*
  ==========================================================
  ACTUALISER
  ==========================================================
  */

  async function onRefresh() {
    setRefreshing(true);
    await loadCategories(false);
  }

  /*
  ==========================================================
  OUVRIR MODAL AJOUT
  ==========================================================
  */

  function openAddModal() {
    setEditingCategory(null);
    setCategoryName("");
    setModalVisible(true);
  }

  /*
  ==========================================================
  OUVRIR MODAL MODIFICATION
  ==========================================================
  */

  function openEditModal(category: Category) {
    setEditingCategory(category);
    setCategoryName(category.name);
    setModalVisible(true);
  }

  /*
  ==========================================================
  FERMER MODAL
  ==========================================================
  */

  function closeModal() {
    if (saving) {
      return;
    }

    setModalVisible(false);
    setEditingCategory(null);
    setCategoryName("");
  }

  /*
  ==========================================================
  VÉRIFIER DOUBLON
  ==========================================================
  */

  function hasDuplicateName(name: string) {
    const normalizedName = name
      .trim()
      .toLowerCase();

    return categories.some((category) => {
      if (
        editingCategory &&
        category.id === editingCategory.id
      ) {
        return false;
      }

      return (
        category.name
          .trim()
          .toLowerCase() === normalizedName
      );
    });
  }

  /*
  ==========================================================
  ENREGISTRER CATÉGORIE
  ==========================================================
  */

  async function saveCategory() {
    if (saving) {
      return;
    }

    const name = categoryName.trim();

    /*
    ========================================================
    VALIDATION
    ========================================================
    */

    if (!name) {
      Alert.alert(
        "Nom requis",
        "Veuillez entrer le nom de la catégorie."
      );

      return;
    }

    if (name.length < 2) {
      Alert.alert(
        "Nom invalide",
        "Le nom de la catégorie doit contenir au moins 2 caractères."
      );

      return;
    }

    if (hasDuplicateName(name)) {
      Alert.alert(
        "Catégorie existante",
        "Cette catégorie existe déjà."
      );

      return;
    }

    try {
      setSaving(true);

      /*
      ======================================================
      MODIFICATION
      ======================================================
      */

      if (editingCategory) {
        const { error } = await supabase
          .from("categories")
          .update({
            name,
          })
          .eq(
            "id",
            editingCategory.id
          );

        if (error) {
          console.log(
            "Erreur modification catégorie :",
            error
          );

          Alert.alert(
            "Erreur",
            error.message ||
              "Impossible de modifier cette catégorie."
          );

          return;
        }

        Alert.alert(
          "Catégorie modifiée",
          "La catégorie a été modifiée avec succès."
        );
      }

      /*
      ======================================================
      AJOUT
      ======================================================
      */

      else {
        /*
        IMPORTANT :
        On ne fournit PAS l'id.
        Supabase/PostgreSQL doit le générer automatiquement.
        */

        const { error } = await supabase
          .from("categories")
          .insert({
            name,
          });

        if (error) {
          console.log(
            "Erreur ajout catégorie :",
            error
          );

          /*
          Cas particulier :
          séquence PostgreSQL désynchronisée.
          */

          if (
            error.message
              .toLowerCase()
              .includes("duplicate key") &&
            error.message
              .toLowerCase()
              .includes("categories_pkey")
          ) {
            Alert.alert(
              "Problème avec l'ID",
              "La base de données essaie d'utiliser un ID déjà existant. Il faut synchroniser la séquence des catégories dans Supabase."
            );
          } else {
            Alert.alert(
              "Erreur",
              error.message ||
                "Impossible d'ajouter cette catégorie."
            );
          }

          return;
        }

        Alert.alert(
          "Catégorie ajoutée",
          "La nouvelle catégorie a été ajoutée avec succès."
        );
      }

      /*
      ======================================================
      FERMER + ACTUALISER
      ======================================================
      */

      setModalVisible(false);
      setEditingCategory(null);
      setCategoryName("");

      await loadCategories(false);
    } catch (error) {
      console.log(
        "Erreur sauvegarde catégorie :",
        error
      );

      Alert.alert(
        "Erreur",
        "Une erreur est survenue."
      );
    } finally {
      setSaving(false);
    }
  }

  /*
  ==========================================================
  CONFIRMATION SUPPRESSION
  ==========================================================
  */

  function confirmDelete(category: Category) {
    Alert.alert(
      "Supprimer la catégorie ?",
      `Voulez-vous vraiment supprimer « ${category.name} » ?`,
      [
        {
          text: "Annuler",
          style: "cancel",
        },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: () =>
            deleteCategory(category),
        },
      ]
    );
  }

  /*
  ==========================================================
  SUPPRESSION
  ==========================================================
  */

  async function deleteCategory(category: Category) {
    try {
      setLoading(true);

      const { error } = await supabase
        .from("categories")
        .delete()
        .eq(
          "id",
          category.id
        );

      if (error) {
        console.log(
          "Erreur suppression catégorie :",
          error
        );

        Alert.alert(
          "Suppression impossible",
          "Impossible de supprimer cette catégorie. Elle est peut-être utilisée par des produits."
        );

        return;
      }

      Alert.alert(
        "Catégorie supprimée",
        "La catégorie a été supprimée avec succès."
      );

      await loadCategories(false);
    } catch (error) {
      console.log(
        "Erreur suppression :",
        error
      );

      Alert.alert(
        "Erreur",
        "Une erreur est survenue pendant la suppression."
      );
    } finally {
      setLoading(false);
    }
  }

  /*
  ==========================================================
  RENDRE UNE CATÉGORIE
  ==========================================================
  */

  function renderCategory({
    item,
    index,
  }: {
    item: Category;
    index: number;
  }) {
    return (
      <View style={styles.categoryCard}>
        <View style={styles.categoryNumber}>
          <Text style={styles.categoryNumberText}>
            {index + 1}
          </Text>
        </View>

        <View style={styles.categoryInfo}>
          <Text
            style={styles.categoryName}
            numberOfLines={2}
          >
            {item.name}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.editButton}
          onPress={() =>
            openEditModal(item)
          }
          activeOpacity={0.7}
        >
          <Pencil
            size={18}
            color="#208AEF"
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() =>
            confirmDelete(item)
          }
          activeOpacity={0.7}
        >
          <Trash2
            size={18}
            color="#EF4444"
          />
        </TouchableOpacity>
      </View>
    );
  }

  /*
  ==========================================================
  ÉCRAN DE CHARGEMENT
  ==========================================================
  */

  if (
    loading &&
    categories.length === 0
  ) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color="#22C55E"
        />

        <Text style={styles.loadingText}>
          Chargement des catégories...
        </Text>
      </View>
    );
  }

  /*
  ==========================================================
  INTERFACE
  ==========================================================
  */

  return (
    <View style={styles.container}>
      {/* HEADER */}

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() =>
            router.back()
          }
        >
          <ArrowLeft
            size={22}
            color="#111827"
          />
        </TouchableOpacity>

        <View style={styles.headerTextContainer}>
          <Text style={styles.title}>
            Catégories
          </Text>

          <Text style={styles.subtitle}>
            Gestion des catégories de produits
          </Text>
        </View>

        <TouchableOpacity
          style={styles.addButton}
          onPress={openAddModal}
          activeOpacity={0.8}
        >
          <Plus
            size={21}
            color="#FFFFFF"
          />
        </TouchableOpacity>
      </View>

      {/* STATISTIQUE */}

      <View style={styles.statsCard}>
        <View>
          <Text style={styles.statsLabel}>
            Total des catégories
          </Text>

          <Text style={styles.statsNumber}>
            {categories.length}
          </Text>
        </View>

        <View style={styles.statsIcon}>
          <Text style={styles.statsIconText}>
            #
          </Text>
        </View>
      </View>

      {/* RECHERCHE */}

      <View style={styles.searchBox}>
        <Search
          size={20}
          color="#94A3B8"
        />

        <TextInput
          placeholder="Rechercher une catégorie..."
          placeholderTextColor="#94A3B8"
          value={search}
          onChangeText={setSearch}
          style={styles.searchInput}
        />

        {search.length > 0 && (
          <TouchableOpacity
            onPress={() =>
              setSearch("")
            }
          >
            <X
              size={19}
              color="#64748B"
            />
          </TouchableOpacity>
        )}
      </View>

      {/* LISTE */}

      <FlatList
        data={filteredCategories}
        keyExtractor={(item) =>
          String(item.id)
        }
        renderItem={renderCategory}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#22C55E"]}
            tintColor="#22C55E"
          />
        }
        contentContainerStyle={
          filteredCategories.length === 0
            ? styles.emptyContainer
            : styles.listContent
        }
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>
              {search
                ? "Aucune catégorie trouvée"
                : "Aucune catégorie"}
            </Text>

            <Text style={styles.emptyText}>
              {search
                ? "Essayez avec un autre mot."
                : "Ajoutez votre première catégorie."}
            </Text>

            {!search && (
              <TouchableOpacity
                style={styles.emptyAddButton}
                onPress={openAddModal}
              >
                <Plus
                  size={18}
                  color="#FFFFFF"
                />

                <Text
                  style={
                    styles.emptyAddButtonText
                  }
                >
                  Ajouter une catégorie
                </Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />

      {/* MODAL */}

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={
            Platform.OS === "ios"
              ? "padding"
              : undefined
          }
        >
          <View style={styles.modalContainer}>
            {/* HEADER MODAL */}

            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {editingCategory
                    ? "Modifier la catégorie"
                    : "Nouvelle catégorie"}
                </Text>

                <Text
                  style={
                    styles.modalSubtitle
                  }
                >
                  {editingCategory
                    ? "Modifiez le nom de la catégorie."
                    : "Ajoutez une catégorie de produits."}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.closeButton}
                onPress={closeModal}
                disabled={saving}
              >
                <X
                  size={21}
                  color="#64748B"
                />
              </TouchableOpacity>
            </View>

            {/* INPUT */}

            <Text style={styles.inputLabel}>
              Nom de la catégorie
            </Text>

            <TextInput
              value={categoryName}
              onChangeText={
                setCategoryName
              }
              placeholder="Ex. Téléphones"
              placeholderTextColor="#94A3B8"
              autoCapitalize="sentences"
              style={styles.modalInput}
              editable={!saving}
              maxLength={80}
              returnKeyType="done"
              onSubmitEditing={
                saveCategory
              }
            />

            {/* BOUTONS */}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={closeModal}
                disabled={saving}
              >
                <Text
                  style={
                    styles.cancelButtonText
                  }
                >
                  Annuler
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveButton}
                onPress={saveCategory}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator
                    size="small"
                    color="#FFFFFF"
                  />
                ) : (
                  <>
                    <Check
                      size={18}
                      color="#FFFFFF"
                    />

                    <Text
                      style={
                        styles.saveButtonText
                      }
                    >
                      {editingCategory
                        ? "Modifier"
                        : "Ajouter"}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

/*
============================================================
STYLES
============================================================
*/

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },

  loadingContainer: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
  },

  loadingText: {
    marginTop: 12,
    color: "#64748B",
    fontSize: 14,
  },

  header: {
    paddingTop:
      Platform.OS === "android"
        ? 45
        : 55,

    paddingHorizontal: 18,
    paddingBottom: 15,

    backgroundColor: "#FFFFFF",

    flexDirection: "row",
    alignItems: "center",

    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,

    alignItems: "center",
    justifyContent: "center",

    backgroundColor: "#F1F5F9",

    marginRight: 12,
  },

  headerTextContainer: {
    flex: 1,
  },

  title: {
    fontSize: 22,
    fontWeight: "800",
    color: "#111827",
  },

  subtitle: {
    marginTop: 3,
    fontSize: 12,
    color: "#64748B",
  },

  addButton: {
    width: 44,
    height: 44,
    borderRadius: 14,

    alignItems: "center",
    justifyContent: "center",

    backgroundColor: "#22C55E",
  },

  statsCard: {
    marginHorizontal: 18,
    marginTop: 18,
    marginBottom: 14,

    padding: 18,

    borderRadius: 18,

    backgroundColor: "#FFFFFF",

    borderWidth: 1,
    borderColor: "#DCFCE7",

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  statsLabel: {
    fontSize: 13,
    color: "#64748B",
  },

  statsNumber: {
    marginTop: 3,
    fontSize: 28,
    fontWeight: "800",
    color: "#22C55E",
  },

  statsIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,

    backgroundColor: "#DCFCE7",

    alignItems: "center",
    justifyContent: "center",
  },

  statsIconText: {
    fontSize: 23,
    fontWeight: "800",
    color: "#22C55E",
  },

  searchBox: {
    marginHorizontal: 18,
    marginBottom: 12,

    height: 52,
    borderRadius: 15,

    backgroundColor: "#FFFFFF",

    borderWidth: 1,
    borderColor: "#E2E8F0",

    paddingHorizontal: 15,

    flexDirection: "row",
    alignItems: "center",
  },

  searchInput: {
    flex: 1,
    marginLeft: 10,

    color: "#111827",
    fontSize: 14,
  },

  listContent: {
    paddingHorizontal: 18,
    paddingBottom: 40,
  },

  categoryCard: {
    minHeight: 65,

    backgroundColor: "#FFFFFF",

    borderRadius: 16,

    marginBottom: 10,

    paddingHorizontal: 10,
    paddingVertical: 10,

    flexDirection: "row",
    alignItems: "center",

    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  categoryNumber: {
    width: 40,
    height: 40,
    borderRadius: 13,

    backgroundColor: "#F0FDF4",

    alignItems: "center",
    justifyContent: "center",

    marginRight: 11,
  },

  categoryNumberText: {
    color: "#16A34A",
    fontSize: 13,
    fontWeight: "800",
  },

  categoryInfo: {
    flex: 1,
    paddingRight: 8,
  },

  categoryName: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1F2937",
  },

  editButton: {
    width: 40,
    height: 40,
    borderRadius: 12,

    backgroundColor: "#EFF6FF",

    alignItems: "center",
    justifyContent: "center",

    marginRight: 7,
  },

  deleteButton: {
    width: 40,
    height: 40,
    borderRadius: 12,

    backgroundColor: "#FEF2F2",

    alignItems: "center",
    justifyContent: "center",
  },

  emptyContainer: {
    flexGrow: 1,

    paddingHorizontal: 18,

    alignItems: "center",
    justifyContent: "center",
  },

  emptyBox: {
    alignItems: "center",
    justifyContent: "center",

    padding: 30,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#111827",

    textAlign: "center",
  },

  emptyText: {
    marginTop: 7,

    fontSize: 13,
    color: "#64748B",

    textAlign: "center",
  },

  emptyAddButton: {
    marginTop: 18,

    height: 46,

    paddingHorizontal: 18,

    borderRadius: 14,

    backgroundColor: "#22C55E",

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },

  emptyAddButtonText: {
    marginLeft: 7,

    color: "#FFFFFF",

    fontSize: 13,
    fontWeight: "800",
  },

  modalOverlay: {
    flex: 1,

    backgroundColor:
      "rgba(15, 23, 42, 0.45)",

    justifyContent: "center",

    paddingHorizontal: 20,
  },

  modalContainer: {
    backgroundColor: "#FFFFFF",

    borderRadius: 22,

    padding: 20,

    width: "100%",
    maxWidth: 500,

    alignSelf: "center",
  },

  modalHeader: {
    flexDirection: "row",

    alignItems: "flex-start",

    justifyContent: "space-between",

    marginBottom: 22,
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#111827",
  },

  modalSubtitle: {
    marginTop: 5,

    fontSize: 12,
    color: "#64748B",

    maxWidth: 280,
  },

  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 12,

    backgroundColor: "#F1F5F9",

    alignItems: "center",
    justifyContent: "center",
  },

  inputLabel: {
    fontSize: 13,

    fontWeight: "700",

    color: "#334155",

    marginBottom: 8,
  },

  modalInput: {
    height: 52,

    borderRadius: 14,

    borderWidth: 1,

    borderColor: "#CBD5E1",

    paddingHorizontal: 15,

    color: "#111827",

    fontSize: 14,

    backgroundColor: "#F8FAFC",
  },

  modalActions: {
    flexDirection: "row",

    marginTop: 20,

    gap: 10,
  },

  cancelButton: {
    flex: 1,

    height: 50,

    borderRadius: 14,

    backgroundColor: "#F1F5F9",

    alignItems: "center",
    justifyContent: "center",
  },

  cancelButtonText: {
    color: "#475569",

    fontSize: 14,

    fontWeight: "700",
  },

  saveButton: {
    flex: 1,

    height: 50,

    borderRadius: 14,

    backgroundColor: "#22C55E",

    alignItems: "center",
    justifyContent: "center",

    flexDirection: "row",
  },

  saveButtonText: {
    marginLeft: 7,

    color: "#FFFFFF",

    fontSize: 14,

    fontWeight: "800",
  },
});