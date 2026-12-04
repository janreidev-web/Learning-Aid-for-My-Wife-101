import fs from "node:fs";
import path from "node:path";
import * as tf from "@tensorflow/tfjs";

function createFsSaveHandler(outDir) {
  return tf.io.withSaveHandler(async (artifacts) => {
    fs.mkdirSync(outDir, { recursive: true });
    const weightsName = "weights.bin";
    const weightData = artifacts.weightData;
    let totalBytes = 0;
    const buffers = [];
    if (Array.isArray(weightData)) {
      for (const buf of weightData) {
        const u8 = new Uint8Array(buf);
        buffers.push(Buffer.from(u8));
        totalBytes += u8.byteLength;
      }
    } else if (weightData) {
      const u8 = new Uint8Array(weightData);
      buffers.push(Buffer.from(u8));
      totalBytes += u8.byteLength;
    }

    fs.writeFileSync(path.join(outDir, weightsName), Buffer.concat(buffers, totalBytes));

    const modelJSON = {
      modelTopology: artifacts.modelTopology,
      format: artifacts.format,
      generatedBy: artifacts.generatedBy,
      convertedBy: artifacts.convertedBy,
      weightsManifest: [
        {
          paths: [weightsName],
          weights: artifacts.weightSpecs,
        },
      ],
    };

    fs.writeFileSync(path.join(outDir, "model.json"), JSON.stringify(modelJSON));
    return {
      modelArtifactsInfo: {
        dateSaved: new Date(),
        modelTopologyType: "JSON",
        weightDataBytes: totalBytes,
      },
    };
  });
}

function loadRawDataset(prefix, size) {
  const dir = path.join("scripts", "dataset_cache");
  const xBuf = fs.readFileSync(path.join(dir, `${prefix}_X.f32`));
  const yBuf = fs.readFileSync(path.join(dir, `${prefix}_y.i32`));
  const labels = JSON.parse(fs.readFileSync(path.join(dir, `${prefix}_labels.json`), "utf8"));

  const xArr = new Float32Array(xBuf.buffer, xBuf.byteOffset, xBuf.byteLength / 4);
  const yArr = new Int32Array(yBuf.buffer, yBuf.byteOffset, yBuf.byteLength / 4);
  const n = yArr.length;
  return { xArr, yArr, n, size, labels };
}

async function trainMathModel() {
  console.log("\n=== Training Math OCR CNN (28x28 -> 15 classes) ===");
  const { xArr, yArr, n, size, labels } = loadRawDataset("math", 28);
  const split = Math.floor(n * 0.85);

  const xTrain = tf.tensor4d(xArr.subarray(0, split * size * size), [split, size, size, 1]);
  const yTrain = tf.oneHot(tf.tensor1d(yArr.subarray(0, split), "int32"), labels.length);
  const xVal = tf.tensor4d(xArr.subarray(split * size * size), [n - split, size, size, 1]);
  const yVal = tf.oneHot(tf.tensor1d(yArr.subarray(split), "int32"), labels.length);

  const model = tf.sequential();
  model.add(tf.layers.conv2d({ inputShape: [size, size, 1], filters: 12, kernelSize: 3, activation: "relu", padding: "same" }));
  model.add(tf.layers.maxPooling2d({ poolSize: 2 }));
  model.add(tf.layers.conv2d({ filters: 24, kernelSize: 3, activation: "relu", padding: "same" }));
  model.add(tf.layers.maxPooling2d({ poolSize: 2 }));
  model.add(tf.layers.flatten());
  model.add(tf.layers.dropout({ rate: 0.2 }));
  model.add(tf.layers.dense({ units: 64, activation: "relu" }));
  model.add(tf.layers.dense({ units: labels.length, activation: "softmax" }));

  model.compile({
    optimizer: tf.train.adam(0.0025),
    loss: "categoricalCrossentropy",
    metrics: ["accuracy"],
  });

  await model.fit(xTrain, yTrain, {
    epochs: 8,
    batchSize: 128,
    validationData: [xVal, yVal],
    shuffle: true,
    callbacks: {
      onEpochEnd: (epoch, logs) => {
        console.log(
          `[Math Epoch ${epoch + 1}/8] loss=${logs.loss.toFixed(4)} acc=${(logs.acc * 100).toFixed(1)}% val_acc=${(logs.val_acc * 100).toFixed(1)}%`
        );
      },
    },
  });

  const outDir = path.join("public", "models", "math-ocr");
  await model.save(createFsSaveHandler(outDir));
  fs.writeFileSync(path.join(outDir, "labels.json"), JSON.stringify({ labels, inputSize: size }));

  xTrain.dispose();
  yTrain.dispose();
  xVal.dispose();
  yVal.dispose();
  model.dispose();
}

async function trainAnimalModel() {
  console.log("\n=== Training Animal Sketch CNN (32x32 -> 8 QuickDraw classes) ===");
  const { xArr, yArr, n, size, labels } = loadRawDataset("animals", 32);
  const split = Math.floor(n * 0.85);

  const xTrain = tf.tensor4d(xArr.subarray(0, split * size * size), [split, size, size, 1]);
  const yTrain = tf.oneHot(tf.tensor1d(yArr.subarray(0, split), "int32"), labels.length);
  const xVal = tf.tensor4d(xArr.subarray(split * size * size), [n - split, size, size, 1]);
  const yVal = tf.oneHot(tf.tensor1d(yArr.subarray(split), "int32"), labels.length);

  const model = tf.sequential();
  model.add(tf.layers.conv2d({ inputShape: [size, size, 1], filters: 16, kernelSize: 3, activation: "relu", padding: "same" }));
  model.add(tf.layers.maxPooling2d({ poolSize: 2 }));
  model.add(tf.layers.conv2d({ filters: 32, kernelSize: 3, activation: "relu", padding: "same" }));
  model.add(tf.layers.maxPooling2d({ poolSize: 2 }));
  model.add(tf.layers.conv2d({ filters: 48, kernelSize: 3, activation: "relu", padding: "same" }));
  model.add(tf.layers.maxPooling2d({ poolSize: 2 }));
  model.add(tf.layers.flatten());
  model.add(tf.layers.dropout({ rate: 0.25 }));
  model.add(tf.layers.dense({ units: 64, activation: "relu" }));
  model.add(tf.layers.dense({ units: labels.length, activation: "softmax" }));

  model.compile({
    optimizer: tf.train.adam(0.002),
    loss: "categoricalCrossentropy",
    metrics: ["accuracy"],
  });

  await model.fit(xTrain, yTrain, {
    epochs: 10,
    batchSize: 128,
    validationData: [xVal, yVal],
    shuffle: true,
    callbacks: {
      onEpochEnd: (epoch, logs) => {
        console.log(
          `[Animal Epoch ${epoch + 1}/10] loss=${logs.loss.toFixed(4)} acc=${(logs.acc * 100).toFixed(1)}% val_acc=${(logs.val_acc * 100).toFixed(1)}%`
        );
      },
    },
  });

  const outDir = path.join("public", "models", "animal-sketch");
  await model.save(createFsSaveHandler(outDir));
  fs.writeFileSync(path.join(outDir, "labels.json"), JSON.stringify({ labels, inputSize: size }));

  xTrain.dispose();
  yTrain.dispose();
  xVal.dispose();
  yVal.dispose();
  model.dispose();
}

await tf.ready();
console.log("TF.js backend:", tf.getBackend());
await trainMathModel();
await trainAnimalModel();
console.log("\nAll models trained and saved to public/models/!");
