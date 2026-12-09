<template>
  <div>
    <v-row>
      <v-col cols="12">
        <h1 class="text-h4 mb-4">Congregation Overview</h1>
      </v-col>
    </v-row>
    
    <!-- First Row: Total Publishers, Regular Pioneers, Elders, MS -->
    <v-row>
      <v-col cols="12" md="6" lg="3">
        <v-card :hover="authStore.isAdmin" :class="{ 'clickable-card': authStore.isAdmin }" :style="authStore.isAdmin ? 'cursor: pointer;' : 'cursor: default;'" @click="authStore.isAdmin && navigateToPublishers()">
          <v-card-text>
            <div class="d-flex align-center">
              <v-icon size="40" color="primary" class="mr-4">mdi-account-group</v-icon>
              <div>
                <div class="text-caption text-grey">Total Publishers</div>
                <div class="text-h4 font-weight-bold">{{ stats.publishers }}</div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
      
      <v-col cols="12" md="6" lg="3">
        <v-card :hover="authStore.isAdmin" :class="{ 'clickable-card': authStore.isAdmin }" :style="authStore.isAdmin ? 'cursor: pointer;' : 'cursor: default;'" @click="authStore.isAdmin && navigateToPublishers('pioneerType', 'RP')">
          <v-card-text>
            <div class="d-flex align-center">
              <v-icon size="40" color="success" class="mr-4">mdi-star</v-icon>
              <div>
                <div class="text-caption text-grey">Regular Pioneers</div>
                <div class="text-h4 font-weight-bold">{{ stats.regularPioneers }}</div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
      
      <v-col cols="12" md="6" lg="3">
        <v-card :hover="authStore.isAdmin" :class="{ 'clickable-card': authStore.isAdmin }" :style="authStore.isAdmin ? 'cursor: pointer;' : 'cursor: default;'" @click="authStore.isAdmin && navigateToPublishers('role', 'Elder')">
          <v-card-text>
            <div class="d-flex align-center">
              <v-icon size="40" color="deep-purple" class="mr-4">mdi-shield-account</v-icon>
              <div>
                <div class="text-caption text-grey">Elders</div>
                <div class="text-h4 font-weight-bold">{{ stats.elders }}</div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
      
      <v-col cols="12" md="6" lg="3">
        <v-card :hover="authStore.isAdmin" :class="{ 'clickable-card': authStore.isAdmin }" :style="authStore.isAdmin ? 'cursor: pointer;' : 'cursor: default;'" @click="authStore.isAdmin && navigateToPublishers('role', 'Ministerial Servant')">
          <v-card-text>
            <div class="d-flex align-center">
              <v-icon size="40" color="blue" class="mr-4">mdi-account-tie</v-icon>
              <div>
                <div class="text-caption text-grey">Ministerial Servants</div>
                <div class="text-h4 font-weight-bold">{{ stats.ministerialServants }}</div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
    
    <!-- Second Row: Unbaptized, Groups, Brothers, Sisters -->
    <v-row>
      <v-col cols="12" md="6" lg="3">
        <v-card :hover="authStore.isAdmin" :class="{ 'clickable-card': authStore.isAdmin }" :style="authStore.isAdmin ? 'cursor: pointer;' : 'cursor: default;'" @click="authStore.isAdmin && navigateToPublishers('role', 'Un-Baptized Publisher')">
          <v-card-text>
            <div class="d-flex align-center">
              <v-icon size="40" color="warning" class="mr-4">mdi-account</v-icon>
              <div>
                <div class="text-caption text-grey">Unbaptized Publishers</div>
                <div class="text-h4 font-weight-bold">{{ stats.unbaptized }}</div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
      
      <v-col cols="12" md="6" lg="3">
        <v-card>
          <v-card-text>
            <div class="d-flex align-center">
              <v-icon size="40" color="indigo" class="mr-4">mdi-account-multiple</v-icon>
              <div>
                <div class="text-caption text-grey">Total Groups</div>
                <div class="text-h4 font-weight-bold">{{ stats.totalGroups }}</div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
      
      <v-col cols="12" md="6" lg="3">
        <v-card :hover="authStore.isAdmin" :class="{ 'clickable-card': authStore.isAdmin }" :style="authStore.isAdmin ? 'cursor: pointer;' : 'cursor: default;'" @click="authStore.isAdmin && navigateToPublishers('gender', 'Male')">
          <v-card-text>
            <div class="d-flex align-center">
              <v-icon size="40" color="blue" class="mr-4">mdi-gender-male</v-icon>
              <div>
                <div class="text-caption text-grey">Brothers</div>
                <div class="text-h4 font-weight-bold">{{ stats.brothers }}</div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
      
      <v-col cols="12" md="6" lg="3">
        <v-card :hover="authStore.isAdmin" :class="{ 'clickable-card': authStore.isAdmin }" :style="authStore.isAdmin ? 'cursor: pointer;' : 'cursor: default;'" @click="authStore.isAdmin && navigateToPublishers('gender', 'Female')">
          <v-card-text>
            <div class="d-flex align-center">
              <v-icon size="40" color="pink" class="mr-4">mdi-gender-female</v-icon>
              <div>
                <div class="text-caption text-grey">Sisters</div>
                <div class="text-h4 font-weight-bold">{{ stats.sisters }}</div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
    
    <!-- Third Row: Teenagers, Children -->
    <v-row>
      <v-col cols="12" md="6" lg="3">
        <v-card :hover="authStore.isAdmin" :class="{ 'clickable-card': authStore.isAdmin }" :style="authStore.isAdmin ? 'cursor: pointer;' : 'cursor: default;'" @click="authStore.isAdmin && navigateToPublishers('ageCategory', 'teenager')">
          <v-card-text>
            <div class="d-flex align-center">
              <v-icon size="40" color="teal" class="mr-4">mdi-account-school</v-icon>
              <div>
                <div class="text-caption text-grey">Teenagers (13-19)</div>
                <div class="text-h4 font-weight-bold">{{ stats.teenagers }}</div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
      
      <v-col cols="12" md="6" lg="3">
        <v-card :hover="authStore.isAdmin" :class="{ 'clickable-card': authStore.isAdmin }" :style="authStore.isAdmin ? 'cursor: pointer;' : 'cursor: default;'" @click="authStore.isAdmin && navigateToPublishers('ageCategory', 'child')">
          <v-card-text>
            <div class="d-flex align-center">
              <v-icon size="40" color="purple" class="mr-4">mdi-baby-face</v-icon>
              <div>
                <div class="text-caption text-grey">Children (1-12)</div>
                <div class="text-h4 font-weight-bold">{{ stats.children }}</div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="6" lg="3">
        <v-card hover class="clickable-card" style="cursor: pointer;" @click="familyDialog = true">
          <v-card-text>
            <div class="d-flex align-center">
              <v-icon size="40" color="cyan-darken-1" class="mr-4">mdi-home-heart</v-icon>
              <div>
                <div class="text-caption text-grey">Publishers Family</div>
                <div class="text-h4 font-weight-bold">{{ stats.families }}</div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Publishers Family Breakdown Dialog -->
    <v-dialog v-model="familyDialog" max-width="640px" scrollable>
      <v-card class="rounded-xl overflow-hidden">
        <v-card-title class="bg-cyan-darken-1 text-white pa-4 d-flex align-center justify-space-between">
          <div class="d-flex align-center">
            <v-icon class="mr-2">mdi-home-heart</v-icon>
            <span class="font-weight-bold">Publishers Family ({{ stats.families }})</span>
          </div>
          <v-btn icon="mdi-close" variant="text" color="white" size="small" @click="familyDialog = false" />
        </v-card-title>
        <v-card-text class="pa-4" style="max-height: 70vh;">
          <v-text-field
            v-model="familySearch"
            label="Search family or member..."
            prepend-inner-icon="mdi-magnify"
            variant="outlined"
            density="compact"
            clearable
            hide-details
            class="mb-4"
          />
          <v-list v-if="filteredFamilies.length > 0" lines="two" class="bg-transparent">
            <v-list-item
              v-for="fam in filteredFamilies"
              :key="fam.name"
              class="mb-2 rounded-lg border"
            >
              <template v-slot:prepend>
                <v-avatar color="cyan-darken-1" variant="tonal">
                  <span class="font-weight-bold">{{ fam.count }}</span>
                </v-avatar>
              </template>
              <v-list-item-title class="font-weight-bold">{{ fam.name }}</v-list-item-title>
              <v-list-item-subtitle>{{ fam.members.join(' • ') }}</v-list-item-subtitle>
              <template v-slot:append>
                <v-chip size="small" color="cyan-darken-1" variant="tonal">
                  {{ fam.count }} {{ fam.count === 1 ? 'member' : 'members' }}
                </v-chip>
              </template>
            </v-list-item>
          </v-list>
          <div v-else class="text-center py-8 text-medium-emphasis">
            No family records found.
          </div>
        </v-card-text>
      </v-card>
    </v-dialog>
    
    <!-- Groups Breakdown -->
    <v-row v-if="groupStats.length > 0">
      <v-col cols="12">
        <v-card>
          <v-card-title>Publishers by Group</v-card-title>
          <v-card-text>
            <v-row>
              <v-col 
                v-for="group in groupStats" 
                :key="group.id"
                cols="12" 
                md="6" 
                lg="3"
              >
                <v-card variant="outlined">
                  <v-card-text>
                    <div class="d-flex align-center">
                      <v-icon size="32" color="primary" class="mr-3">mdi-account-group-outline</v-icon>
                      <div>
                        <div class="text-subtitle-2 font-weight-bold">{{ group.name }}</div>
                        <div class="text-h5 font-weight-bold text-primary">{{ group.count }}</div>
                        <div class="text-caption text-grey">
                          {{ group.males }} M / {{ group.females }} F
                        </div>
                      </div>
                    </div>
                  </v-card-text>
                </v-card>
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '@/config/firebase'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

// Navigation function for clickable stats
const navigateToPublishers = (filterKey, filterValue) => {
  if (!authStore.isAdmin) return
  if (filterKey && filterValue) {
    router.push({
      name: 'PublishersList',
      query: { [filterKey]: filterValue }
    })
  } else {
    router.push({ name: 'PublishersList' })
  }
}

const stats = ref({
  publishers: 0,
  regularPioneers: 0,
  elders: 0,
  ministerialServants: 0,
  unbaptized: 0,
  totalGroups: 0,
  brothers: 0,
  sisters: 0,
  aged: 0,
  adults: 0,
  youngsters: 0,
  teenagers: 0,
  children: 0,
  families: 0
})

const groupStats = ref([])
const familyStats = ref([])
const familyDialog = ref(false)
const familySearch = ref('')

const filteredFamilies = computed(() => {
  const q = (familySearch.value || '').trim().toLowerCase()
  if (!q) return familyStats.value
  return familyStats.value.filter(f =>
    f.name.toLowerCase().includes(q) ||
    f.members.some(m => m.toLowerCase().includes(q))
  )
})

const loadStats = async () => {
  try {
    // Load publishers
    const publishersSnapshot = await getDocs(collection(db, 'publishers'))
    const publishers = publishersSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))
    
    stats.value.publishers = publishers.length
    
    // Count statistics based on Publishers List structure
    publishers.forEach(publisher => {
      // Pioneer types (RP only, no auxiliary)
      if (publisher.pioneerType === 'RP') stats.value.regularPioneers++
      
      // Elders and MS
      if (publisher.role === 'Elder') stats.value.elders++
      if (publisher.role === 'Ministerial Servant') stats.value.ministerialServants++
      
      // Unbaptized Publishers (based on role)
      if (publisher.role === 'Un-Baptized Publisher') stats.value.unbaptized++
      
      // Gender (Male/Female from Publishers List)
      if (publisher.gender === 'Male') stats.value.brothers++
      if (publisher.gender === 'Female') stats.value.sisters++
      
      // Dynamic Age Computation (Ignore static ageCategory which may be outdated)
      if (publisher.dob) {
        const d = publisher.dob.toDate ? publisher.dob.toDate() : new Date(publisher.dob)
        const now = new Date()
        let age = now.getFullYear() - d.getFullYear()
        const m = now.getMonth() - d.getMonth()
        if (m < 0 || (m === 0 && now.getDate() < d.getDate())) {
          age--
        }
        
        if (age <= 12) stats.value.children++
        else if (age <= 19) stats.value.teenagers++
        else if (age <= 35) stats.value.youngsters++
        else if (age <= 59) stats.value.adults++
        else stats.value.aged++
      }
    })
    
    // Load groups
    const groupsSnapshot = await getDocs(collection(db, 'groups'))
    const groups = groupsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))
    
    stats.value.totalGroups = groups.length

    // Calculate families breakdown (based on Family column in Publishers List)
    const familyMap = new Map()
    publishers.forEach(p => {
      const famRaw = (p.family || '').trim()
      if (!famRaw) return
      const key = famRaw.toLowerCase()
      if (!familyMap.has(key)) {
        familyMap.set(key, { name: famRaw, count: 0, members: [] })
      }
      const entry = familyMap.get(key)
      entry.count++
      if (p.name) entry.members.push(p.name)
    })
    familyStats.value = Array.from(familyMap.values()).sort((a, b) => a.name.localeCompare(b.name))
    stats.value.families = familyStats.value.length
    
    // Calculate publishers per group
    groupStats.value = groups.map(group => {
      const groupPublishers = publishers.filter(p => p.groupId === group.id)
      const males = groupPublishers.filter(p => p.gender === 'Male').length
      const females = groupPublishers.filter(p => p.gender === 'Female').length
      
      return {
        id: group.id,
        name: group.name,
        count: groupPublishers.length,
        males,
        females
      }
    }).sort((a, b) => a.name.localeCompare(b.name))
    
  } catch (error) {
    console.error('Error loading stats:', error)
  }
}

onMounted(() => {
  loadStats()
})
</script>

<style scoped>
.clickable-card {
  cursor: pointer;
  transition: transform 0.2s;
}

.clickable-card:hover {
  transform: translateY(-2px);
}
</style>
