<template>
  <v-app-bar elevation="0" app height="64">
    <!-- Hamburger menu -->
    <v-app-bar-nav-icon 
      @click="$emit('toggle-drawer')"
      class="mr-0"
    />
    
    <v-app-bar-title class="brand-title ms-1">
      <router-link to="/" class="text-decoration-none">
        <div class="brand-badge clickable" :title="displayTitle">
          <span class="brand-text">{{ displayTitle }}</span>
        </div>
      </router-link>
    </v-app-bar-title>
    
    <v-spacer />
    
    <!-- Admin Notifications (Access Requests) -->
    <v-btn
      v-if="authStore.isAdmin"
      icon
      variant="text"
      @click="openNotificationModal"
      class="mr-1"
    >
      <v-badge
        v-if="pendingRequests.length > 0"
        :content="pendingRequests.length"
        color="error"
        floating
      >
        <v-icon>mdi-bell-outline</v-icon>
      </v-badge>
      <v-icon v-else>mdi-bell-outline</v-icon>
      <v-tooltip activator="parent" location="bottom">Access Requests</v-tooltip>
    </v-btn>

    <!-- Theme Toggle -->
    <v-btn 
      icon 
      variant="text"
      @click="toggleTheme"
      class="mr-1"
    >
      <v-icon>{{ isDark ? 'mdi-white-balance-sunny' : 'mdi-weather-night' }}</v-icon>
      <v-tooltip activator="parent" location="bottom">Toggle Theme</v-tooltip>
    </v-btn>
    
    <v-menu offset-y>
      <template v-slot:activator="{ props }">
        <v-btn icon v-bind="props" class="mr-2">
          <v-avatar size="36" color="primary" variant="tonal">
            <v-img 
              v-if="authStore.user?.photoURL" 
              :src="authStore.user.photoURL"
              alt="User avatar"
            />
            <span v-else class="text-body-2 font-weight-bold">
              {{ (authStore.user?.displayName || authStore.user?.email || '?')[0].toUpperCase() }}
            </span>
          </v-avatar>
        </v-btn>
      </template>
      
      <v-list rounded="lg" min-width="200">
        <v-list-item>
          <v-list-item-title class="text-body-2 font-weight-bold">
            {{ authStore.user?.displayName || authStore.user?.email }}
          </v-list-item-title>
          <v-list-item-subtitle class="text-caption">
            {{ authStore.userRole }}
          </v-list-item-subtitle>
        </v-list-item>
        
        <v-divider class="my-1" />
        
        <v-list-item @click="goToProfile" prepend-icon="mdi-account-outline" rounded="lg">
          <v-list-item-title>My Profile</v-list-item-title>
        </v-list-item>
        
        <v-list-item @click="handleLogout" prepend-icon="mdi-logout" rounded="lg" color="error">
          <v-list-item-title>Logout</v-list-item-title>
        </v-list-item>
      </v-list>
    </v-menu>

    <!-- Admin Access Requests Notification Modal -->
    <v-dialog v-model="notificationDialog" max-width="750px" scrollable>
      <v-card class="rounded-xl overflow-hidden">
        <v-card-title class="bg-primary text-white pa-4 d-flex align-center">
          <v-icon class="mr-2">mdi-bell-ring-outline</v-icon>
          <span>Access Requests</span>
          <v-chip
            v-if="pendingRequests.length > 0"
            size="small"
            color="white"
            variant="tonal"
            class="ml-3 font-weight-bold"
          >
            {{ pendingRequests.length }} Pending
          </v-chip>
          <v-spacer />
          <v-btn icon="mdi-close" variant="text" size="small" color="white" @click="notificationDialog = false" />
        </v-card-title>

        <v-card-text class="pa-4" style="max-height: 75vh; overflow-y: auto;">
          <v-alert
            v-if="notifSuccess"
            type="success"
            variant="tonal"
            class="mb-4 rounded-lg"
            closable
            @click:close="notifSuccess = ''"
          >
            {{ notifSuccess }}
          </v-alert>

          <v-alert
            v-if="notifError"
            type="error"
            variant="tonal"
            class="mb-4 rounded-lg"
            closable
            @click:close="notifError = ''"
          >
            {{ notifError }}
          </v-alert>

          <div v-if="loadingNotifData" class="text-center pa-8">
            <v-progress-circular indeterminate color="primary" />
            <div class="text-body-2 text-medium-emphasis mt-3">Loading congregation publishers...</div>
          </div>

          <div v-else-if="pendingRequests.length === 0" class="text-center pa-8 text-medium-emphasis">
            <v-icon size="48" color="grey-lighten-1" class="mb-3">mdi-bell-check-outline</v-icon>
            <div class="text-subtitle-1 font-weight-medium">No pending access requests</div>
            <div class="text-caption mt-1">New requests from the login screen will appear here.</div>
          </div>

          <div v-else class="d-flex flex-column ga-4">
            <v-card
              v-for="req in pendingRequests"
              :key="req.id"
              variant="outlined"
              class="rounded-xl pa-4"
            >
              <div class="d-flex align-start justify-space-between flex-wrap ga-2 mb-3">
                <div>
                  <div class="text-subtitle-1 font-weight-bold">{{ req.name }}</div>
                  <div class="text-body-2 text-medium-emphasis">{{ req.email }}</div>
                </div>
                <v-chip size="x-small" color="warning" variant="tonal">
                  {{ formatRequestDate(req.createdAt) }}
                </v-chip>
              </div>

              <v-row dense>
                <v-col cols="12">
                  <v-checkbox
                    v-model="requestSelections[req.id].isCircuitOverseer"
                    label="Circuit Overseer"
                    color="primary"
                    density="compact"
                    hide-details
                    @update:model-value="(val) => { if (val) requestSelections[req.id].role = 'viewer' }"
                  />
                </v-col>
                <v-col cols="12" sm="5">
                  <v-select
                    v-model="requestSelections[req.id].role"
                    :items="appRoles"
                    item-title="title"
                    item-value="value"
                    label="Access Level"
                    variant="outlined"
                    density="compact"
                    :disabled="requestSelections[req.id].isCircuitOverseer"
                    :hint="requestSelections[req.id].isCircuitOverseer ? 'Strictly Viewer only (max 10 days)' : ''"
                    :persistent-hint="requestSelections[req.id].isCircuitOverseer"
                    hide-details="auto"
                  />
                </v-col>
                <v-col cols="12" sm="7">
                  <v-autocomplete
                    v-if="!requestSelections[req.id].isCircuitOverseer"
                    v-model="requestSelections[req.id].publisherId"
                    :items="publisherOptions"
                    item-title="title"
                    item-value="id"
                    label="Select Publisher"
                    variant="outlined"
                    density="compact"
                    prepend-inner-icon="mdi-account-check"
                    clearable
                    hint="User must be a publisher of congregation"
                    persistent-hint
                  >
                    <template v-slot:item="{ props, item }">
                      <v-list-item v-bind="props" :subtitle="item.raw.subtitle">
                        <template v-slot:prepend>
                          <v-icon color="primary">mdi-account</v-icon>
                        </template>
                      </v-list-item>
                    </template>
                  </v-autocomplete>
                  <v-alert
                    v-else
                    type="info"
                    variant="tonal"
                    density="compact"
                    class="text-caption mb-0"
                  >
                    Circuit Overseer receives temporary Viewer access for 10 days.
                  </v-alert>
                </v-col>
              </v-row>

              <div class="d-flex justify-end ga-2 mt-3">
                <v-btn
                  color="error"
                  variant="text"
                  size="small"
                  :loading="processingRequestId === req.id"
                  @click="rejectRequest(req)"
                >
                  Reject
                </v-btn>
                <v-btn
                  color="primary"
                  variant="flat"
                  size="small"
                  prepend-icon="mdi-check"
                  :disabled="!requestSelections[req.id]?.role || (!requestSelections[req.id]?.isCircuitOverseer && !requestSelections[req.id]?.publisherId)"
                  :loading="processingRequestId === req.id"
                  @click="approveRequest(req)"
                >
                  Approve &amp; Add User
                </v-btn>
              </div>
            </v-card>
          </div>
        </v-card-text>

        <v-card-actions class="pa-4 pt-0">
          <v-spacer />
          <v-btn variant="text" @click="notificationDialog = false">Close</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-app-bar>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { useTheme } from 'vuetify'
import { useAuthStore } from '@/stores/auth'
import { useRouter } from 'vue-router'
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  setDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore'
import { db } from '@/config/firebase'
import { logActivity } from '@/utils/logging'

defineEmits(['toggle-drawer'])

const authStore = useAuthStore()
const router = useRouter()
const theme = useTheme()

const isDark = computed(() => theme.global.current.value.dark)
const displayTitle = computed(() => authStore.congregationName?.trim() || 'Congregation Tools')

// Admin Access Request Notifications
const notificationDialog = ref(false)
const pendingRequests = ref([])
const publishers = ref([])
const groups = ref([])
const loadingNotifData = ref(false)
const processingRequestId = ref(null)
const notifSuccess = ref('')
const notifError = ref('')
const requestSelections = reactive({})
let unsubscribeRequests = null

const appRoles = [
  { title: 'Admin (Full Access)', value: 'admin' },
  { title: 'Editor (Standard)', value: 'editor' },
  { title: 'Viewer (Read Only)', value: 'viewer' }
]

const publisherOptions = computed(() => {
  return [...publishers.value]
    .filter(p => p.role !== 'Removed' && p.status !== 'Removed')
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
    .map(p => {
      const gName = groups.value.find(g => g.id === p.groupId)?.name
      const subParts = []
      if (p.role) subParts.push(p.role)
      if (gName) subParts.push(`Group: ${gName}`)
      if (p.family) subParts.push(`Family: ${p.family}`)

      return {
        id: p.id,
        name: p.name,
        title: p.family ? `${p.name} (${p.family})` : p.name,
        subtitle: subParts.length > 0 ? subParts.join(' • ') : (p.role || 'Publisher'),
        role: p.role,
        groupId: p.groupId
      }
    })
})

const ensureRequestSelections = () => {
  pendingRequests.value.forEach(req => {
    if (!requestSelections[req.id]) {
      const reqNameLower = (req.name || '').trim().toLowerCase()
      const matchedPub = publisherOptions.value.find(
        p => p.name && p.name.trim().toLowerCase() === reqNameLower
      )
      const isCO = Boolean(req.isCircuitOverseer)
      requestSelections[req.id] = {
        isCircuitOverseer: isCO,
        role: isCO ? 'viewer' : 'editor',
        publisherId: isCO ? null : (matchedPub ? matchedPub.id : null)
      }
    }
  })
}

const startRequestsListener = () => {
  if (unsubscribeRequests || !authStore.isAdmin) return
  const q = query(collection(db, 'accessRequests'), where('status', '==', 'pending'))
  unsubscribeRequests = onSnapshot(q, (snap) => {
    pendingRequests.value = snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
    ensureRequestSelections()
  }, (err) => {
    console.error('Error listening to access requests:', err)
  })
}

const stopRequestsListener = () => {
  if (unsubscribeRequests) {
    unsubscribeRequests()
    unsubscribeRequests = null
  }
  pendingRequests.value = []
}

watch(() => authStore.isAdmin, (isAdmin) => {
  if (isAdmin) {
    startRequestsListener()
  } else {
    stopRequestsListener()
  }
}, { immediate: true })

const loadCongregationPublishers = async () => {
  if (publishers.value.length > 0 && groups.value.length > 0) return
  loadingNotifData.value = true
  try {
    const [pubSnap, grpSnap] = await Promise.all([
      getDocs(collection(db, 'publishers')),
      getDocs(collection(db, 'groups'))
    ])
    publishers.value = pubSnap.docs.map(d => ({ id: d.id, ...d.data() }))
    groups.value = grpSnap.docs.map(d => ({ id: d.id, ...d.data() }))
    ensureRequestSelections()
  } catch (err) {
    console.error('Error loading publishers for access requests:', err)
    notifError.value = 'Failed to load congregation publishers.'
  } finally {
    loadingNotifData.value = false
  }
}

const openNotificationModal = async () => {
  notifSuccess.value = ''
  notifError.value = ''
  notificationDialog.value = true
  await loadCongregationPublishers()
}

const formatRequestDate = (ts) => {
  if (!ts) return 'Just now'
  const d = ts.toDate ? ts.toDate() : new Date(ts)
  return isNaN(d.getTime()) ? 'Just now' : d.toLocaleString()
}

const approveRequest = async (req) => {
  const sel = requestSelections[req.id]
  const isCO = Boolean(sel?.isCircuitOverseer)
  const effectiveRole = isCO ? 'viewer' : sel?.role

  if (!effectiveRole || (!isCO && !sel?.publisherId)) {
    notifError.value = isCO
      ? 'Please confirm Access Level.'
      : 'Please select both Access Level and a Congregation Publisher.'
    return
  }

  let pub = null
  if (!isCO) {
    pub = publishers.value.find(p => p.id === sel.publisherId)
    if (!pub) {
      notifError.value = 'Selected publisher not found in congregation.'
      return
    }
  }

  processingRequestId.value = req.id
  notifError.value = ''
  notifSuccess.value = ''
  try {
    const emailLower = (req.email || '').toLowerCase().trim()
    const existingSnap = await getDocs(query(collection(db, 'users'), where('email', '==', emailLower)))
    const existingDoc = existingSnap.docs[0]
    const userDocId = existingDoc ? existingDoc.id : `user_${Date.now()}`

    const spiritualRole = isCO
      ? 'Circuit Overseer'
      : ((pub.role && ['Elder', 'Ministerial Servant', 'Publisher'].includes(pub.role)) ? pub.role : 'Publisher')

    const expiresAtDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000)

    const userData = {
      displayName: req.name?.trim() || pub?.name || emailLower,
      email: emailLower,
      role: effectiveRole,
      spiritualRole,
      groupId: isCO ? null : (pub.groupId || null),
      publisherId: isCO ? null : pub.id,
      publisherName: isCO ? null : pub.name,
      isHostAdmin: false,
      ...(isCO ? { accessExpiresAt: Timestamp.fromDate(expiresAtDate) } : {})
    }
    if (!existingDoc) {
      userData.createdAt = serverTimestamp()
    }

    await setDoc(doc(db, 'users', userDocId), userData, { merge: true })
    await updateDoc(doc(db, 'accessRequests', req.id), {
      status: 'approved'
    })

    const approverName = authStore.user?.displayName || authStore.user?.email || 'Admin'
    const requestedAtStr = formatRequestDate(req.createdAt)
    const coNote = isCO ? ` as Circuit Overseer (expires ${expiresAtDate.toLocaleDateString()})` : ''
    await logActivity(
      authStore,
      'Access Approved',
      `Approved access request for ${userData.displayName} (${emailLower}) as ${effectiveRole}${coNote} | Requested: ${requestedAtStr} | Approved by: ${approverName}`,
      null,
      null,
      existingDoc ? existingDoc.data() : { requestedAt: requestedAtStr, requestName: req.name, requestEmail: emailLower },
      userData
    )

    notifSuccess.value = `Approved ${userData.displayName} as ${isCO ? 'Circuit Overseer (Viewer, 10 days)' : effectiveRole}.`
  } catch (err) {
    console.error('Error approving access request:', err)
    notifError.value = 'Failed to approve access request.'
  } finally {
    processingRequestId.value = null
  }
}

const rejectRequest = async (req) => {
  processingRequestId.value = req.id
  notifError.value = ''
  notifSuccess.value = ''
  try {
    await updateDoc(doc(db, 'accessRequests', req.id), {
      status: 'rejected'
    })
    const approverName = authStore.user?.displayName || authStore.user?.email || 'Admin'
    await logActivity(
      authStore,
      'Access Rejected',
      `Rejected access request for ${req.name} (${req.email}) | Requested: ${formatRequestDate(req.createdAt)} | Rejected by: ${approverName}`,
      null,
      null,
      { status: 'pending', name: req.name, email: req.email },
      { status: 'rejected' }
    )
    notifSuccess.value = `Rejected access request for ${req.name}.`
  } catch (err) {
    console.error('Error rejecting access request:', err)
    notifError.value = 'Failed to reject access request.'
  } finally {
    processingRequestId.value = null
  }
}

onMounted(async () => {
  const savedTheme = localStorage.getItem('theme')
  if (savedTheme) {
    theme.global.name.value = savedTheme
  }
  if (!authStore.congregationName) {
    await authStore.fetchCongSettings()
  }
  if (authStore.isAdmin) {
    startRequestsListener()
  }
})

onUnmounted(() => {
  stopRequestsListener()
})

const toggleTheme = () => {
  theme.global.name.value = theme.global.current.value.dark ? 'light' : 'dark'
  localStorage.setItem('theme', theme.global.name.value)
}

const goToProfile = () => {
  router.push('/profile')
}

const handleLogout = async () => {
  await authStore.logout()
  router.push('/login')
}
</script>

<style scoped>
:deep(.v-toolbar-title.brand-title),
:deep(.brand-title) {
  margin-inline-start: 4px !important;
}

.brand-badge {
  display: inline-flex;
  align-items: center;
  background: linear-gradient(135deg, #6366F1, #8B5CF6);
  color: white;
  padding: 6px 16px;
  border-radius: 10px;
  font-weight: 700;
  font-size: 0.95rem;
  letter-spacing: -0.01em;
  box-shadow: 0 2px 12px rgba(99, 102, 241, 0.35);
  max-width: 100%;
}

.brand-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 600px) {
  .brand-badge {
    font-size: 0.85rem;
    padding: 4px 10px;
    max-width: calc(100vw - 160px);
  }
}
</style>
