import { Figtree_400Regular, Figtree_600SemiBold, Figtree_700Bold, useFonts } from '@expo-google-fonts/figtree';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withTiming
} from 'react-native-reanimated';
import { useAppStore } from '../store/appStore';

interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  image: string;
  rating: number;
  inStock: boolean;
  description: string;
  recommendedFor: string[];
}

export default function MarketplaceScreen() {
  const [fontsLoaded] = useFonts({
    Figtree_400Regular,
    Figtree_600SemiBold,
    Figtree_700Bold,
  });

  const { weatherData } = useAppStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortOrder, setSortOrder] = useState<'low-high' | 'high-low'>('low-high');
  const [products, setProducts] = useState<Product[]>([]);
  
  // Scroll tracking for collapsible header
  const scrollY = useRef(0);
  const lastScrollY = useRef(0);
  const headerTranslateY = useSharedValue(0);
  const HEADER_HEIGHT = 220; // Approximate height of search section

  // Mock product data based on agricultural needs
  const mockProducts: Product[] = [
    // Seeds
    { id: '1', name: 'Rice Seeds (Premium)', category: 'Seeds', price: 450, image: '🌾', rating: 4.5, inStock: true, description: 'High-yield rice seeds', recommendedFor: ['Rice', 'Paddy'] },
    { id: '2', name: 'Wheat Seeds (Hybrid)', category: 'Seeds', price: 380, image: '🌾', rating: 4.7, inStock: true, description: 'Disease-resistant wheat', recommendedFor: ['Wheat'] },
    { id: '3', name: 'Cotton Seeds', category: 'Seeds', price: 520, image: '🌱', rating: 4.3, inStock: true, description: 'BT Cotton seeds', recommendedFor: ['Cotton'] },
    { id: '4', name: 'Maize Seeds', category: 'Seeds', price: 290, image: '🌽', rating: 4.6, inStock: true, description: 'Sweet corn variety', recommendedFor: ['Maize', 'Corn'] },
    { id: '5', name: 'Sugarcane Sets', category: 'Seeds', price: 180, image: '🌿', rating: 4.4, inStock: true, description: 'High sugar content', recommendedFor: ['Sugarcane'] },
    
    // Fertilizers
    { id: '6', name: 'NPK Fertilizer (50kg)', category: 'Fertilizers', price: 1200, image: '💊', rating: 4.8, inStock: true, description: 'Balanced NPK 19:19:19', recommendedFor: ['All'] },
    { id: '7', name: 'Urea (50kg)', category: 'Fertilizers', price: 850, image: '💊', rating: 4.5, inStock: true, description: 'Nitrogen fertilizer', recommendedFor: ['All'] },
    { id: '8', name: 'Organic Compost (25kg)', category: 'Fertilizers', price: 420, image: '🌱', rating: 4.9, inStock: true, description: 'Organic matter', recommendedFor: ['All'] },
    { id: '9', name: 'Phosphate Fertilizer', category: 'Fertilizers', price: 980, image: '💊', rating: 4.6, inStock: true, description: 'DAP fertilizer', recommendedFor: ['All'] },
    
    // Pesticides
    { id: '10', name: 'Insecticide Spray', category: 'Pesticides', price: 650, image: '🧪', rating: 4.4, inStock: true, description: 'Broad spectrum', recommendedFor: ['All'] },
    { id: '11', name: 'Fungicide Powder', category: 'Pesticides', price: 580, image: '🧪', rating: 4.5, inStock: true, description: 'Disease control', recommendedFor: ['All'] },
    { id: '12', name: 'Herbicide Solution', category: 'Pesticides', price: 720, image: '🧪', rating: 4.3, inStock: true, description: 'Weed killer', recommendedFor: ['All'] },
    { id: '13', name: 'Organic Neem Oil', category: 'Pesticides', price: 380, image: '🌿', rating: 4.7, inStock: true, description: 'Natural pesticide', recommendedFor: ['All'] },
    
    // Equipment
    { id: '14', name: 'Drip Irrigation Kit', category: 'Equipment', price: 3500, image: '💧', rating: 4.8, inStock: true, description: 'Water-saving system', recommendedFor: ['All'] },
    { id: '15', name: 'Sprinkler System', category: 'Equipment', price: 2800, image: '💦', rating: 4.6, inStock: true, description: 'Automated watering', recommendedFor: ['All'] },
    { id: '16', name: 'Hand Sprayer', category: 'Equipment', price: 450, image: '🔧', rating: 4.5, inStock: true, description: 'Manual sprayer', recommendedFor: ['All'] },
    { id: '17', name: 'Soil pH Meter', category: 'Equipment', price: 890, image: '📊', rating: 4.7, inStock: true, description: 'Digital pH tester', recommendedFor: ['All'] },
    { id: '18', name: 'Garden Tools Set', category: 'Equipment', price: 1250, image: '🔨', rating: 4.4, inStock: true, description: '10-piece tool kit', recommendedFor: ['All'] },
    
    // Irrigation
    { id: '19', name: 'Water Pump (1HP)', category: 'Irrigation', price: 5500, image: '⚙️', rating: 4.6, inStock: true, description: 'Submersible pump', recommendedFor: ['All'] },
    { id: '20', name: 'PVC Pipes (100ft)', category: 'Irrigation', price: 1200, image: '🔩', rating: 4.5, inStock: true, description: 'Durable pipes', recommendedFor: ['All'] },
    { id: '21', name: 'Water Tank (500L)', category: 'Irrigation', price: 3200, image: '🛢️', rating: 4.7, inStock: true, description: 'Storage tank', recommendedFor: ['All'] },
    
    // Soil Amendments
    { id: '22', name: 'Lime Powder (25kg)', category: 'Soil', price: 320, image: '⚪', rating: 4.5, inStock: true, description: 'pH adjustment', recommendedFor: ['All'] },
    { id: '23', name: 'Gypsum (50kg)', category: 'Soil', price: 480, image: '⚪', rating: 4.4, inStock: true, description: 'Soil conditioner', recommendedFor: ['All'] },
    { id: '24', name: 'Mulch (Organic)', category: 'Soil', price: 350, image: '🌾', rating: 4.6, inStock: true, description: 'Moisture retention', recommendedFor: ['All'] },
  ];

  const categories = ['All', 'Seeds', 'Fertilizers', 'Pesticides', 'Equipment', 'Irrigation', 'Soil'];

  useEffect(() => {
    setProducts(mockProducts);
  }, []);

  const getRecommendedProducts = () => {
    // Based on weather conditions, recommend specific products
    if (!weatherData) return [];
    
    const recommendations: string[] = [];
    
    // High temperature - recommend irrigation
    if (weatherData.temperature > 30) {
      recommendations.push('Irrigation', 'Equipment');
    }
    
    // High humidity - recommend pesticides
    if (weatherData.humidity > 70) {
      recommendations.push('Pesticides');
    }
    
    // Low rainfall - recommend irrigation
    if (weatherData.rainfall < 50) {
      recommendations.push('Irrigation');
    }
    
    return recommendations;
  };

  const filteredProducts = products
    .filter(product => {
      // Filter by search query
      const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           product.description.toLowerCase().includes(searchQuery.toLowerCase());
      
      // Filter by category
      const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory;
      
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      // Sort by price
      if (sortOrder === 'low-high') {
        return a.price - b.price;
      } else {
        return b.price - a.price;
      }
    });

  const recommendedCategories = getRecommendedProducts();

  const handleScroll = (event: any) => {
    const currentScrollY = event.nativeEvent.contentOffset.y;
    const scrollDiff = currentScrollY - lastScrollY.current;

    // Only start hiding after scrolling past the header
    if (currentScrollY > 100) {
      if (scrollDiff > 0 && currentScrollY > scrollY.current) {
        // Scrolling down - hide header
        headerTranslateY.value = withTiming(-HEADER_HEIGHT, { duration: 200 });
      } else if (scrollDiff < 0) {
        // Scrolling up - show header
        headerTranslateY.value = withTiming(0, { duration: 200 });
      }
    } else {
      // At top - always show header
      headerTranslateY.value = withTiming(0, { duration: 200 });
    }

    scrollY.current = currentScrollY;
    lastScrollY.current = currentScrollY;
  };

  const animatedHeaderStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: headerTranslateY.value }],
    };
  });

  const renderProduct = ({ item, index }: { item: Product; index: number }) => (
    <Animated.View
      entering={FadeInDown.delay(index * 50).duration(400)}
      style={styles.productCard}
    >
      <Pressable style={styles.productContent}>
        <View style={styles.productImageContainer}>
          <Text style={styles.productEmoji}>{item.image}</Text>
          {recommendedCategories.includes(item.category) && (
            <View style={styles.recommendedBadge}>
              <Text style={styles.recommendedText}>⭐</Text>
            </View>
          )}
        </View>
        
        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
          <Text style={styles.productCategory}>{item.category}</Text>
          
          <View style={styles.ratingContainer}>
            <Text style={styles.ratingText}>⭐ {item.rating}</Text>
            <Text style={[styles.stockText, { color: item.inStock ? '#8bae66' : '#d03f3f' }]}>
              {item.inStock ? 'In Stock' : 'Out of Stock'}
            </Text>
          </View>
          
          <Text style={styles.productPrice}>₹{item.price}</Text>
          
          <Pressable style={styles.addButton}>
            <Text style={styles.addButtonText}>Add to Cart</Text>
          </Pressable>
        </View>
      </Pressable>
    </Animated.View>
  );

  if (!fontsLoaded) {
    return (
      <LinearGradient
        colors={['#fbfff6ff', '#dbffb5ff', '#72ae3eff']}
        style={styles.container}
      >
        <ActivityIndicator size="large" color="#ebd5ab" />
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={['#fbfff6ff', '#dbffb5ff', '#72ae3eff']}
      style={styles.container}
    >
      {/* Fixed Header with Animation */}
      <Animated.View style={[styles.fixedHeader, animatedHeaderStyle]}>
        <View style={styles.searchSection}>
          {/* Search Bar */}
          <View style={styles.searchBar}>
            <Feather name="search" size={20} color="#8bae66" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search products..."
              placeholderTextColor="#8bae66"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          {/* Category Filters */}
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.categoryScroll}
          >
            {categories.map((category) => (
              <Pressable
                key={category}
                style={[
                  styles.categoryChip,
                  selectedCategory === category && styles.categoryChipActive
                ]}
                onPress={() => setSelectedCategory(category)}
              >
                <Text style={[
                  styles.categoryChipText,
                  selectedCategory === category && styles.categoryChipTextActive
                ]}>
                  {category}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Sort Options */}
          <View style={styles.sortContainer}>
            <Text style={styles.sortLabel}>Sort by Price:</Text>
            <Pressable
              style={[styles.sortButton, sortOrder === 'low-high' && styles.sortButtonActive]}
              onPress={() => setSortOrder('low-high')}
            >
              <Feather name="arrow-up" size={16} color={sortOrder === 'low-high' ? '#1b211a' : '#ebd5ab'} />
              <Text style={[styles.sortButtonText, sortOrder === 'low-high' && styles.sortButtonTextActive]}>
                Low to High
              </Text>
            </Pressable>
            <Pressable
              style={[styles.sortButton, sortOrder === 'high-low' && styles.sortButtonActive]}
              onPress={() => setSortOrder('high-low')}
            >
              <Feather name="arrow-down" size={16} color={sortOrder === 'high-low' ? '#1b211a' : '#ebd5ab'} />
              <Text style={[styles.sortButtonText, sortOrder === 'high-low' && styles.sortButtonTextActive]}>
                High to Low
              </Text>
            </Pressable>
          </View>
        </View>
      </Animated.View>

      <ScrollView 
        contentContainerStyle={styles.content}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {/* Header */}
        <Text style={styles.header}>Marketplace</Text>

        {/* Spacer for fixed header */}
        <View style={{ height: HEADER_HEIGHT }} />

        {/* Weather-based Recommendations */}
        {recommendedCategories.length > 0 && (
          <Animated.View
            entering={FadeInDown.delay(100).duration(400)}
            style={styles.recommendationCard}
          >
            <Text style={styles.recommendationTitle}>🌤️ Recommended for Current Weather</Text>
            <Text style={styles.recommendationText}>
              Based on current conditions (Temp: {weatherData?.temperature}°C, Humidity: {weatherData?.humidity}%), 
              we recommend: {recommendedCategories.join(', ')}
            </Text>
          </Animated.View>
        )}

        {/* Product Grid */}
        <View style={styles.productsContainer}>
          <Text style={styles.resultsText}>
            {filteredProducts.length} Products Found
          </Text>
          
          <FlatList
            data={filteredProducts}
            renderItem={renderProduct}
            keyExtractor={(item) => item.id}
            numColumns={2}
            columnWrapperStyle={styles.productRow}
            scrollEnabled={false}
            contentContainerStyle={styles.productGrid}
          />
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 60,
  },
  header: {
    fontSize: 32,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#1b211a',
    marginBottom: 20,
  },
  fixedHeader: {
    position: 'absolute',
    top: 80,
    left: 0,
    right: 0,
    zIndex: 1000,
    backgroundColor: 'transparent',
  },
  searchSection: {
    marginTop: 20,
    paddingBottom: 16,
    padding: 20,

  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1b211a',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    fontFamily: 'Figtree_400Regular',
    color: '#ebd5ab',
  },
  categoryScroll: {
    marginBottom: 16,
  },
  categoryChip: {
    backgroundColor: '#1b211a',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#8bae66',
  },
  categoryChipActive: {
    backgroundColor: '#ebd5ab',
  },
  categoryChipText: {
    fontSize: 14,
    fontFamily: 'Figtree_600SemiBold',
    color: '#ebd5ab',
  },
  categoryChipTextActive: {
    color: '#1b211a',
  },
  sortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sortLabel: {
    fontSize: 14,
    fontFamily: 'Figtree_600SemiBold',
    color: '#1b211a',
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1b211a',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 4,
  },
  sortButtonActive: {
    backgroundColor: '#ebd5ab',
  },
  sortButtonText: {
    fontSize: 12,
    fontFamily: 'Figtree_600SemiBold',
    color: '#ebd5ab',
  },
  sortButtonTextActive: {
    color: '#1b211a',
  },
  recommendationCard: {
    backgroundColor: '#1b211a',
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  recommendationTitle: {
    fontSize: 16,
    fontFamily: 'Figtree_700Bold',
    color: '#ebd5ab',
    marginBottom: 8,
  },
  recommendationText: {
    fontSize: 14,
    fontFamily: 'Figtree_400Regular',
    color: '#8bae66',
    lineHeight: 20,
  },
  productsContainer: {
    marginBottom: 20,
  },
  resultsText: {
    fontSize: 16,
    fontFamily: 'Figtree_600SemiBold',
    color: '#1b211a',
    marginBottom: 16,
  },
  productGrid: {
    paddingBottom: 20,
  },
  productRow: {
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  productCard: {
    width: '48%',
    backgroundColor: '#1b211a',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  productContent: {
    padding: 12,
  },
  productImageContainer: {
    backgroundColor: '#628141',
    borderRadius: 12,
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    position: 'relative',
  },
  productEmoji: {
    fontSize: 48,
  },
  recommendedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#ebd5ab',
    borderRadius: 12,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recommendedText: {
    fontSize: 12,
  },
  productInfo: {
    gap: 4,
  },
  productName: {
    fontSize: 14,
    fontFamily: 'Figtree_700Bold',
    color: '#ebd5ab',
    marginBottom: 2,
  },
  productCategory: {
    fontSize: 11,
    fontFamily: 'Figtree_400Regular',
    color: '#8bae66',
    marginBottom: 4,
  },
  ratingContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  ratingText: {
    fontSize: 12,
    fontFamily: 'Figtree_600SemiBold',
    color: '#ebd5ab',
  },
  stockText: {
    fontSize: 10,
    fontFamily: 'Figtree_600SemiBold',
  },
  productPrice: {
    fontSize: 18,
    fontFamily: 'Figtree_700Bold',
    color: '#ebd5ab',
    marginBottom: 8,
  },
  addButton: {
    backgroundColor: '#8bae66',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  addButtonText: {
    fontSize: 12,
    fontFamily: 'Figtree_700Bold',
    color: '#1b211a',
  },
});
