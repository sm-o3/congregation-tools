<template>
  <div class="login-wrapper fill-height d-flex align-center justify-center py-10 px-4">
    <v-card class="login-card elevation-0" max-width="450" width="100%">
      
      <!-- Top Decorative Bar -->
      <div class="card-top-bar"></div>
      
      <v-card-text class="pa-sm-10 pa-6 text-center">
        
        <!-- Logo/Icon -->
        <div class="logo-wrapper mx-auto mb-6 elevation-3">
          <v-icon size="40" color="white">mdi-account-group</v-icon>
        </div>
        
        <h1 class="text-h4 font-weight-bold mb-2 login-title">Congregation Tools</h1>
        <p class="text-body-1 text-medium-emphasis mb-8">
          Welcome! Please sign in with your authorized Google account to continue.
        </p>
        
        <v-alert 
          v-if="authStore.error" 
          type="error" 
          variant="tonal"
          class="mb-6 rounded-lg text-left"
          closable
        >
          {{ authStore.error }}
        </v-alert>
        
        <v-btn 
          block 
          size="x-large" 
          color="primary"
          variant="flat"
          class="login-btn font-weight-bold text-subtitle-1"
          :loading="authStore.loading"
          @click="handleSignIn"
          prepend-icon="mdi-google"
          elevation="4"
        >
          Continue with Google
        </v-btn>

        <v-btn
          block
          size="large"
          color="secondary"
          variant="tonal"
          class="mt-4 rounded-xl font-weight-medium"
          prepend-icon="mdi-account-plus-outline"
          @click="openRequestDialog"
        >
          Request Access
        </v-btn>
        
        <div class="mt-8 text-caption text-medium-emphasis">
          Secure access restricted to authorized personnel.
        </div>
      </v-card-text>
    </v-card>

    <!-- Access Request Modal -->
    <v-dialog v-model="requestDialog" max-width="440" persistent>
      <v-card class="rounded-xl overflow-hidden">
        <v-card-title class="bg-primary text-white pa-4 d-flex align-center">
          <v-icon class="mr-2">mdi-account-plus-outline</v-icon>
          <span>Request Access</span>
          <v-spacer />
          <v-btn icon="mdi-close" variant="text" size="small" color="white" @click="closeRequestDialog" />
        </v-card-title>

        <v-card-text class="pa-5">
          <p class="text-body-2 text-medium-emphasis mb-4">
            Enter your name and Google email address to request access from the congregation administrator.
          </p>

          <v-alert
            v-if="requestSuccess"
            type="success"
            variant="tonal"
            class="mb-4 rounded-lg"
          >
            {{ requestSuccess }}
          </v-alert>

          <v-alert
            v-if="requestError"
            type="error"
            variant="tonal"
            class="mb-4 rounded-lg"
            closable
            @click:close="requestError = ''"
          >
            {{ requestError }}
          </v-alert>

          <v-form ref="requestFormRef" v-model="isRequestValid" @submit.prevent="submitAccessRequest">
            <v-text-field
              v-model="requestForm.name"
              label="Name"
              variant="outlined"
              prepend-inner-icon="mdi-account-outline"
              :rules="[v => !!(v && v.trim()) || 'Name is required']"
              class="mb-3"
              :disabled="!!requestSuccess"
            />
            <v-text-field
              v-model="requestForm.email"
              label="Email ID"
              type="email"
              variant="outlined"
              prepend-inner-icon="mdi-email-outline"
              :rules="emailRules"
              :disabled="!!requestSuccess"
              class="mb-2"
            />
            <v-checkbox
              v-model="requestForm.isCircuitOverseer"
              label="Circuit Overseer"
              color="primary"
              density="comfortable"
              hint="Temporary Viewer access (valid for max 10 days)"
              persistent-hint
              :disabled="!!requestSuccess"
            />
          </v-form>
        </v-card-text>

        <v-card-actions class="pa-4 pt-0">
          <v-spacer />
          <v-btn variant="text" @click="closeRequestDialog">
            {{ requestSuccess ? 'Close' : 'Cancel' }}
          </v-btn>
          <v-btn
            v-if="!requestSuccess"
            color="primary"
            variant="flat"
            :loading="submittingRequest"
            :disabled="!isRequestValid"
            @click="submitAccessRequest"
          >
            Submit
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '@/config/firebase'
import { useAuthStore } from '@/stores/auth'
import { useRouter } from 'vue-router'

const authStore = useAuthStore()
const router = useRouter()

const requestDialog = ref(false)
const requestFormRef = ref(null)
const isRequestValid = ref(false)
const submittingRequest = ref(false)
const requestSuccess = ref('')
const requestError = ref('')
const requestForm = ref({
  name: '',
  email: '',
  isCircuitOverseer: false
})

const emailRules = [
  v => !!(v && v.trim()) || 'Email ID is required',
  v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((v || '').trim()) || 'Enter a valid Email ID'
]

const openRequestDialog = () => {
  requestForm.value = { name: '', email: '', isCircuitOverseer: false }
  requestSuccess.value = ''
  requestError.value = ''
  requestDialog.value = true
}

const closeRequestDialog = () => {
  requestDialog.value = false
}

const submitAccessRequest = async () => {
  if (requestFormRef.value) {
    const { valid } = await requestFormRef.value.validate()
    if (!valid) return
  }

  submittingRequest.value = true
  requestError.value = ''
  try {
    const cleanName = requestForm.value.name.trim()
    const cleanEmail = requestForm.value.email.trim().toLowerCase()
    const isCO = Boolean(requestForm.value.isCircuitOverseer)

    await addDoc(collection(db, 'accessRequests'), {
      name: cleanName,
      email: cleanEmail,
      isCircuitOverseer: isCO,
      status: 'pending',
      createdAt: serverTimestamp()
    })

    // Record in Activity Logs (who requested access and when)
    try {
      await addDoc(collection(db, 'logs'), {
        timestamp: serverTimestamp(),
        userId: 'anonymous',
        userName: cleanName,
        action: 'Access Requested',
        details: `${cleanName} (${cleanEmail}) requested access${isCO ? ' as Circuit Overseer' : ''}`,
        month: null,
        year: null,
        newData: {
          name: cleanName,
          email: cleanEmail,
          isCircuitOverseer: isCO
        }
      })
    } catch (logErr) {
      console.warn('Could not log access request:', logErr)
    }

    requestSuccess.value = 'Access request submitted! An administrator will review your request.'
  } catch (err) {
    console.error('Error submitting access request:', err)
    requestError.value = 'Failed to submit access request. Please try again.'
  } finally {
    submittingRequest.value = false
  }
}

const handleSignIn = async () => {
  const success = await authStore.signInWithGoogle()
  if (success) {
    router.push('/')
  }
}
</script>

<style scoped>
.login-wrapper {
  min-height: 100vh;
  /* Rich gradient background */
  background: linear-gradient(135deg, #1A1333 0%, #0F0D1A 40%, #2A1B54 100%);
  position: relative;
  overflow: hidden;
}

/* Decorative background elements */
.login-wrapper::before {
  content: '';
  position: absolute;
  top: -10%;
  left: -10%;
  width: 50%;
  height: 50%;
  background: radial-gradient(circle, rgba(99, 102, 241, 0.4) 0%, rgba(0, 0, 0, 0) 70%);
  filter: blur(60px);
  z-index: 0;
}

.login-wrapper::after {
  content: '';
  position: absolute;
  bottom: -10%;
  right: -10%;
  width: 50%;
  height: 50%;
  background: radial-gradient(circle, rgba(139, 92, 246, 0.4) 0%, rgba(0, 0, 0, 0) 70%);
  filter: blur(60px);
  z-index: 0;
}

.login-card {
  position: relative;
  z-index: 1;
  border-radius: 24px !important;
  /* Glass effect handled by global style.css but reinforced here for the standalone page */
  background: rgba(30, 27, 46, 0.6) !important;
  backdrop-filter: blur(24px) saturate(1.8);
  -webkit-backdrop-filter: blur(24px) saturate(1.8);
  border: 1px solid rgba(255, 255, 255, 0.08) !important;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6) !important;
  overflow: hidden;
}

.card-top-bar {
  height: 6px;
  width: 100%;
  background: linear-gradient(90deg, #6366F1, #8B5CF6, #F59E0B);
}

.logo-wrapper {
  width: 80px;
  height: 80px;
  border-radius: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%);
  transform: rotate(-5deg);
  transition: transform 0.3s ease;
}

.login-card:hover .logo-wrapper {
  transform: rotate(0deg) scale(1.05);
}

.login-title {
  background: linear-gradient(to right, #E2E8F0, #A78BFA);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.login-btn {
  border-radius: 14px !important;
  letter-spacing: 0.5px !important;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.login-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(99, 102, 241, 0.4) !important;
}

@media (max-width: 600px) {
  .login-card {
    border-radius: 20px !important;
  }
}
</style>
