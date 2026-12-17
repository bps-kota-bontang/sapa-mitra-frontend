<template>
  <div class="configuration-grid">
    <el-card class="configuration-card">
      <el-text class="configuration-title">Data Pejabat Pembuat Komitmen</el-text>
      <el-form @submit.prevent style="margin-top: 15px" :rules="rulesPpk" ref="formPpkRef" v-loading="loading"
        :model="formPpk" label-width="auto" label-position="top">
        <el-form-item label="Nama" required prop="name">
          <el-input @keyup.enter="save(formPpkRef, formPpk, 'AUTHORITY')" size="large" v-model="formPpk.name"
            placeholder="Masukkan Nama" />
        </el-form-item>
        <el-form-item label="NIP" required prop="nip">
          <el-input @keyup.enter="save(formPpkRef, formPpk, 'AUTHORITY')" size="large" v-model="formPpk.nip"
            placeholder="Masukkan NIP" />
        </el-form-item>
        <el-form-item label="Alamat" required prop="address">
          <el-input @keyup.enter="save(formPpkRef, formPpk, 'AUTHORITY')" size="large" v-model="formPpk.address"
            placeholder="Masukkan Alamat" />
        </el-form-item>
        <el-form-item style="margin-top: 30px">
          <el-button type="primary" size="large" style="width: 100%"
            @click="save(formPpkRef, formPpk, 'AUTHORITY')">Simpan</el-button>
        </el-form-item>
      </el-form>
    </el-card>
    <el-card class="configuration-card">
      <el-text class="configuration-title">Data Batas Atas Honor</el-text>
      <el-form @submit.prevent style="margin-top: 15px" :rules="rulesRate" ref="formRateRef" v-loading="loading"
        :model="formRate" label-width="auto" label-position="top">
        <el-form-item label="Pencacahan" required prop="enumeration">
          <el-input @keyup.enter="save(formRateRef, formRate, 'RATE')" :formatter="formatNumber"
            :parser="formatParserNumber" size="large" v-model="formRate.enumeration"
            placeholder="Masukkan batas atas honor pencacahan" />
        </el-form-item>
        <el-form-item label="Pemeriksaan" required prop="supervision">
          <el-input @keyup.enter="save(formRateRef, formRate, 'RATE')" :formatter="formatNumber"
            :parser="formatParserNumber" size="large" v-model="formRate.supervision"
            placeholder="Masukkan batas atas honor pemeriksaan" />
        </el-form-item>
        <el-form-item label="Pengolahan" required prop="processing">
          <el-input @keyup.enter="save(formRateRef, formRate, 'RATE')" :formatter="formatNumber"
            :parser="formatParserNumber" size="large" v-model="formRate.processing"
            placeholder="Masukkan batas atas honor pengolahan" />
        </el-form-item>
        <el-form-item style="margin-top: 30px">
          <el-button type="primary" size="large" style="width: 100%"
            @click="save(formRateRef, formRate, 'RATE')">Simpan</el-button>
        </el-form-item>
      </el-form>
    </el-card>
    <el-card class="configuration-card sk-configuration-card">
      <el-text class="configuration-title">Konfigurasi Surat Keputusan</el-text>
      <el-form @submit.prevent style="margin-top: 15px" :rules="rulesSK" ref="formSKRef" v-loading="loading"
        :model="formSK" label-width="auto" label-position="top">
        <div class="sk-form-grid">
          <el-form-item label="Wilayah BPS (APP_REGION)">
            <el-input :model-value="appRegion" readonly placeholder="APP_REGION belum tersedia" />
          </el-form-item>
          <el-form-item label="Nama Kepala Satker" required prop="headName">
            <el-input v-model="formSK.headName" placeholder="Masukkan nama penandatangan SK" />
          </el-form-item>
          <el-form-item label="NIP Kepala Satker" required prop="headNip">
            <el-input v-model="formSK.headNip" placeholder="Masukkan NIP penandatangan SK" />
          </el-form-item>
        </div>
        <el-form-item label="Mengingat — dasar hukum (satu per baris)" required prop="consideringText">
          <el-input v-model="formSK.consideringText" type="textarea" :rows="7"
            placeholder="Masukkan setiap dasar hukum pada baris tersendiri" />
        </el-form-item>
        <el-form-item label="Memperhatikan — dasar anggaran/DIPA" required prop="budgetReference">
          <el-input v-model="formSK.budgetReference" type="textarea" :rows="3"
            placeholder="Contoh: DIPA BPS ... Nomor ... tanggal ..." />
        </el-form-item>
        <el-form-item style="margin-top: 20px">
          <el-button type="primary" size="large" style="width: 100%" :loading="savingSK"
            @click="saveSK">Simpan Konfigurasi SK</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<style scoped>
.configuration-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 480px));
  gap: 30px;
  align-items: start;
}

.sk-configuration-card {
  grid-column: 1 / -1;
  max-width: 990px;
}

.sk-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 20px;
}

.configuration-card {
  width: 100%;
  box-sizing: border-box;
  padding: 10px 20px 5px;
  border-radius: 30px;
}

.configuration-title {
  font-size: 22pt;
  font-weight: 500;
}

@media (max-width: 768px) {
  .configuration-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
  }

  .configuration-title {
    font-size: 18pt;
  }

  .sk-form-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

<script lang="ts" setup>
import { ref, reactive, watch, onMounted } from "vue";
import { ElNotification, type FormInstance, type FormRules } from "element-plus";
import { getAuthority, createConfiguration, getRate, getSKConfiguration } from "@/api/configurationApi";
import { formatNumber, formatParserNumber } from "@/utils/currency";

const initialStatePpk = {
  name: "",
  nip: "",
  address: "",
};

const initialStateRate = {
  enumeration: "",
  supervision: "",
  processing: "",
};

const initialStateSK = {
  headName: "",
  headNip: "",
  consideringText: "",
  budgetReference: "",
};

const rulesPpk = reactive<FormRules<any>>({
  name: [
    {
      required: true,
      message: "Nama perlu terisi",
      trigger: "blur",
    },
  ],
  nip: [
    {
      required: true,
      message: "NIP perlu terisi",
      trigger: "blur",
    },
  ],
  address: [
    {
      required: true,
      message: "Alamat perlu terisi",
      trigger: "blur",
    },
  ],
});

const rulesRate = reactive<FormRules<any>>({
  enumeration: [
    {
      required: true,
      message: "Batas atas honor pencacahan perlu terisi",
      trigger: "blur",
    },
  ],
  supervision: [
    {
      required: true,
      message: "Batas atas honor pemeriksaan perlu terisi",
      trigger: "blur",
    },
  ],
  processing: [
    {
      required: true,
      message: "Batas atas honor pengolahan perlu terisi",
      trigger: "blur",
    },
  ],
});

const rulesSK = reactive<FormRules<any>>({
  headName: [{ required: true, whitespace: true, message: "Nama Kepala Satker perlu terisi", trigger: "blur" }],
  headNip: [{ required: true, whitespace: true, message: "NIP Kepala Satker perlu terisi", trigger: "blur" }],
  consideringText: [{ required: true, whitespace: true, message: "Dasar hukum perlu terisi", trigger: "blur" }],
  budgetReference: [{ required: true, whitespace: true, message: "Dasar anggaran perlu terisi", trigger: "blur" }],
});

const formPpkRef = ref<FormInstance>();
const formRateRef = ref<FormInstance>();
const formSKRef = ref<FormInstance>();
const appRegion = ref("");
const formPpk = reactive({ ...initialStatePpk });
const formRate = reactive({ ...initialStateRate });
const formSK = reactive({ ...initialStateSK });
const loading = ref(false);
const savingSK = ref(false);
const error = ref("");
const feedback = ref({
  title: "",
  message: "",
  type: "",
});

const save = async (formEl: FormInstance | undefined, formData: any, type: string) => {
  if (!formEl) return;

  formEl.validate(async (valid) => {
    loading.value = true;
    error.value = "";

    if (!valid) {
      loading.value = false;
      return;
    }

    try {
      const { data, message } = await createConfiguration(formData, type);
      feedback.value = {
        title: "Success",
        message: message,
        type: "success",
      };
    } catch (e) {
      if (e instanceof Error) {
        feedback.value = {
          title: "Error",
          message: e.message,
          type: "error",
        };
      }
    } finally {
      loading.value = false;
    }
  });
};

const fetchDataPpk = async () => {
  loading.value = true;
  error.value = "";

  try {
    const { data, message } = await getAuthority();
    Object.assign(formPpk, data.value);
  } catch (e) {
    if (e instanceof Error) {
      error.value = e.message;
    }
  } finally {
    loading.value = false;
  }
};

const fetchDataRate = async () => {
  loading.value = true;
  error.value = "";

  try {
    const { data, message } = await getRate();
    Object.assign(formRate, data.value);
  } catch (e) {
    if (e instanceof Error) {
      error.value = e.message;
    }
  } finally {
    loading.value = false;
  }
};

const fetchDataSK = async () => {
  loading.value = true;
  error.value = "";

  try {
    const { data } = await getSKConfiguration();
    const value = data?.value;
    appRegion.value = value?.appRegion ?? "";
    if (value) {
      Object.assign(formSK, {
        headName: value.headName ?? "",
        headNip: value.headNip ?? "",
        consideringText: Array.isArray(value.considering) ? value.considering.join("\n") : "",
        budgetReference: value.budgetReference ?? "",
      });
    }
  } catch (e) {
    if (e instanceof Error) error.value = e.message;
  } finally {
    loading.value = false;
  }
};

const saveSK = async () => {
  const valid = await formSKRef.value?.validate().catch(() => false);
  if (!valid) return;

  savingSK.value = true;
  try {
    const { message } = await createConfiguration({
      headName: formSK.headName.trim(),
      headNip: formSK.headNip.trim(),
      considering: formSK.consideringText.split(/\r?\n/).map((item) => item.trim()).filter(Boolean),
      budgetReference: formSK.budgetReference.trim(),
    }, "SK");
    ElNotification({ title: "Success", message, type: "success" });
  } catch (e) {
    ElNotification({
      title: "Error",
      message: e instanceof Error ? e.message : "Gagal menyimpan konfigurasi SK",
      type: "error",
    });
  } finally {
    savingSK.value = false;
  }
};

watch(
  () => feedback.value,
  (feedback: any) => {
    if (feedback.message != "") {
      ElNotification({
        title: feedback.title,
        message: feedback.message,
        type: feedback.type,
      });
    }
  },
  { immediate: true }
);

onMounted(async () => {
  await fetchDataPpk();
  await fetchDataRate();
  await fetchDataSK();
});
</script>
